import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type CreateRole,
  type Role,
  type RoleQuery,
  type UpdateRole,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS, AuditService, type AuditAction } from '@/modules/audit';
import { assertOrganizationWide, isOrganizationWide, type AuthContext } from '@/modules/auth';

import { roleConflict, roleNotFound } from './role-errors';
import { normalizeName, toRole } from './roles.mapper';
import { RoleStore, type RoleRecord } from './roles.types';

export type RolePage = { items: Role[]; nextCursor: string | null };

const KEY_ID_LENGTH = 12;

/**
 * A41 Role và permission. Roles belong to the organization, so every action needs the permission
 * for the whole organization. Default roles are read-only: copy one to customize.
 */
@Injectable()
export class RolesService {
  constructor(
    private readonly store: RoleStore,
    private readonly audit: AuditService,
  ) {}

  /** The role list also feeds the role picker of A40, so `user.manage` is enough to read it. */
  async list(auth: AuthContext, query: RoleQuery): Promise<RolePage> {
    if (!isOrganizationWide(auth, PERMISSIONS.USER_MANAGE)) {
      assertOrganizationWide(auth, PERMISSIONS.ROLE_MANAGE);
    }
    const rows = await this.store.list(auth.organizationId, query.cursor, query.limit + 1);
    const items = rows.slice(0, query.limit).map(toRole);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  async create(auth: AuthContext, input: CreateRole): Promise<Role> {
    assertOrganizationWide(auth, PERMISSIONS.ROLE_MANAGE);
    await this.assertNameFree(auth.organizationId, input.name);
    const source = input.copyFromRoleId ? await this.load(auth, input.copyFromRoleId) : undefined;
    const created = await this.store.create(auth.organizationId, {
      key: `custom_${randomUUID().replaceAll('-', '').slice(0, KEY_ID_LENGTH)}`,
      name: input.name,
      permissions: source?.permissions ?? [],
    });
    await this.record(auth, AUDIT_ACTIONS.ROLE_CREATED, { after: created });
    return toRole(created);
  }

  async update(auth: AuthContext, id: string, input: UpdateRole): Promise<Role> {
    assertOrganizationWide(auth, PERMISSIONS.ROLE_MANAGE);
    const before = await this.load(auth, id);
    this.assertEditable(before);
    if (input.name !== undefined) {
      await this.assertNameFree(auth.organizationId, input.name, id);
    }
    const after = await this.store.update(auth.organizationId, id, input);
    await this.record(auth, AUDIT_ACTIONS.ROLE_UPDATED, { before, after });
    return toRole(after);
  }

  async remove(auth: AuthContext, id: string): Promise<void> {
    assertOrganizationWide(auth, PERMISSIONS.ROLE_MANAGE);
    const before = await this.load(auth, id);
    this.assertEditable(before);
    if (before.userCount > 0) {
      throw roleConflict('The role is still given to staff', {
        reason: 'in_use',
        userCount: before.userCount,
      });
    }
    await this.store.remove(auth.organizationId, id);
    await this.record(auth, AUDIT_ACTIONS.ROLE_DELETED, { before }, id);
  }

  private async load(auth: AuthContext, id: string): Promise<RoleRecord> {
    const role = await this.store.find(auth.organizationId, id);
    if (!role) {
      throw roleNotFound();
    }
    return role;
  }

  private assertEditable(role: RoleRecord): void {
    if (role.isSystem) {
      throw roleConflict('A default role cannot be changed', { reason: 'system_role' });
    }
  }

  private async assertNameFree(
    organizationId: string,
    name: string,
    exceptId?: string,
  ): Promise<void> {
    const wanted = normalizeName(name);
    const clash = (await this.store.names(organizationId)).some(
      (role) => role.id !== exceptId && normalizeName(role.name) === wanted,
    );
    if (clash) {
      throw roleConflict('Another role already has this name', { reason: 'name_taken' });
    }
  }

  private record(
    auth: AuthContext,
    action: AuditAction,
    change: { before?: RoleRecord; after?: RoleRecord },
    resourceId = change.after?.id,
  ): Promise<void> {
    const { before, after } = change;
    return this.audit.record({
      organizationId: auth.organizationId,
      actorId: auth.userId,
      action,
      resourceType: 'role',
      resourceId,
      before,
      after,
    });
  }
}
