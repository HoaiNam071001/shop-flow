import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type CreateStaff,
  type ResetPassword,
  type Staff,
  type StaffGrantInput,
  type StaffQuery,
  type UpdateStaff,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { AUDIT_ACTIONS, AuditService, type AuditAction } from '@/modules/audit';
import { assertOrganizationWide, PasswordService, type AuthContext } from '@/modules/auth';

import { staffConflict, staffNotFound, unknownGrantTarget } from './staff-errors';
import { StaffStore } from './staff.types';

export type StaffPage = { items: Staff[]; nextCursor: string | null };

const EMAIL_TAKEN = 'The email already belongs to another account';

/**
 * A40 Nhân viên. Accounts are organization-level data, so every action needs `user.manage` for the
 * whole organization. The last active owner can neither lose the owner role nor be locked.
 */
@Injectable()
export class StaffService {
  constructor(
    private readonly store: StaffStore,
    private readonly passwords: PasswordService,
    private readonly audit: AuditService,
  ) {}

  async list(auth: AuthContext, query: StaffQuery): Promise<StaffPage> {
    this.assertAllowed(auth);
    const rows = await this.store.list({
      organizationId: auth.organizationId,
      status: query.status,
      branchId: query.branchId,
      q: query.q === '' ? undefined : query.q,
      afterId: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  async create(auth: AuthContext, input: CreateStaff): Promise<Staff> {
    this.assertAllowed(auth);
    await this.assertGrantTargets(auth, input.grants);
    const taken = await this.store.findByEmail(auth.organizationId, input.email);
    if (taken) {
      throw staffConflict(EMAIL_TAKEN, { reason: 'email_taken', staff: { name: taken.name } });
    }
    const passwordHash = await this.passwords.hash(input.password);
    const created = await orConflict(
      this.store.create(auth.organizationId, { ...input, passwordHash }),
      EMAIL_TAKEN,
    );
    await this.record(auth, AUDIT_ACTIONS.STAFF_CREATED, undefined, created);
    return created;
  }

  async update(auth: AuthContext, id: string, input: UpdateStaff): Promise<Staff> {
    this.assertAllowed(auth);
    const before = await this.load(auth, id);
    if (input.grants) {
      await this.assertGrantTargets(auth, input.grants);
    }
    const ownerRoleId = await this.store.ownerRoleId(auth.organizationId);
    const isOwner = (grants: readonly StaffGrantInput[]): boolean =>
      grants.some((grant) => grant.branchId === null && grant.roleId === ownerRoleId);
    if (input.grants && isOwner(before.grants) && !isOwner(input.grants)) {
      await this.assertNotLastOwner(auth, before);
    }
    const after = await this.store.update(auth.organizationId, id, input);
    await this.record(auth, AUDIT_ACTIONS.STAFF_UPDATED, before, after);
    return after;
  }

  async lock(auth: AuthContext, id: string): Promise<Staff> {
    this.assertAllowed(auth);
    if (id === auth.userId) {
      throw staffConflict('You cannot lock your own account', { reason: 'self_lock' });
    }
    const before = await this.load(auth, id);
    if (before.status === 'locked') {
      return before;
    }
    await this.assertNotLastOwner(auth, before);
    const after = await this.store.setStatus(auth.organizationId, id, 'locked');
    await this.record(auth, AUDIT_ACTIONS.STAFF_LOCKED, before, after);
    return after;
  }

  async unlock(auth: AuthContext, id: string): Promise<Staff> {
    this.assertAllowed(auth);
    const before = await this.load(auth, id);
    if (before.status === 'active') {
      return before;
    }
    const after = await this.store.setStatus(auth.organizationId, id, 'active');
    await this.record(auth, AUDIT_ACTIONS.STAFF_UNLOCKED, before, after);
    return after;
  }

  async resetPassword(auth: AuthContext, id: string, input: ResetPassword): Promise<void> {
    this.assertAllowed(auth);
    const staff = await this.load(auth, id);
    await this.store.setPassword(
      auth.organizationId,
      id,
      await this.passwords.hash(input.password),
    );
    await this.record(auth, AUDIT_ACTIONS.STAFF_PASSWORD_RESET, undefined, staff);
  }

  private assertAllowed(auth: AuthContext): void {
    assertOrganizationWide(auth, PERMISSIONS.USER_MANAGE);
  }

  private async load(auth: AuthContext, id: string): Promise<Staff> {
    const staff = await this.store.find(auth.organizationId, id);
    if (!staff) {
      throw staffNotFound();
    }
    return staff;
  }

  private async assertGrantTargets(
    auth: AuthContext,
    grants: readonly StaffGrantInput[],
  ): Promise<void> {
    const unknown = await this.store.countUnknownRefs(auth.organizationId, {
      roleIds: grants.map((grant) => grant.roleId),
      branchIds: grants.flatMap((grant) => (grant.branchId === null ? [] : [grant.branchId])),
    });
    if (unknown > 0) {
      throw unknownGrantTarget();
    }
  }

  private async assertNotLastOwner(auth: AuthContext, staff: Staff): Promise<void> {
    const ownerRoleId = await this.store.ownerRoleId(auth.organizationId);
    const isOwner = staff.grants.some(
      (grant) => grant.branchId === null && grant.roleId === ownerRoleId,
    );
    if (staff.status !== 'active' || !isOwner) {
      return;
    }
    if ((await this.store.countOtherOwners(auth.organizationId, staff.id)) === 0) {
      throw staffConflict('This is the last active owner', { reason: 'last_owner' });
    }
  }

  private record(
    auth: AuthContext,
    action: AuditAction,
    before: Staff | undefined,
    after: Staff,
  ): Promise<void> {
    return this.audit.record({
      organizationId: auth.organizationId,
      actorId: auth.userId,
      action,
      resourceType: 'user',
      resourceId: after.id,
      before,
      after,
    });
  }
}
