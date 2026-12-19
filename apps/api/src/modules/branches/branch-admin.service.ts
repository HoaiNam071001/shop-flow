import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type BranchAdminQuery,
  type BranchDetail,
  type CreateBranch,
  type UpdateBranch,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { AUDIT_ACTIONS, AuditService, type AuditAction } from '@/modules/audit';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { BranchAdminStore } from './branch-admin.types';
import { branchConflict, branchNotFound, organizationWideOnly } from './branch-errors';

export type BranchDetailPage = { items: BranchDetail[]; nextCursor: string | null };

const CODE_TAKEN = 'The branch code is already used';

/**
 * A50 Chi nhánh. `branch.manage` lets a manager see and edit the branches of their grants; adding,
 * stopping and restarting a branch needs the permission for the whole organization.
 */
@Injectable()
export class BranchAdminService {
  constructor(
    private readonly store: BranchAdminStore,
    private readonly audit: AuditService,
  ) {}

  async list(auth: AuthContext, query: BranchAdminQuery): Promise<BranchDetailPage> {
    const rows = await this.store.list({
      organizationId: auth.organizationId,
      scope: branchScopeFor(auth, PERMISSIONS.BRANCH_MANAGE),
      status: query.status,
      q: query.q === '' ? undefined : query.q,
      afterCode: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.code : null };
  }

  async create(auth: AuthContext, input: CreateBranch): Promise<BranchDetail> {
    this.assertOrganizationWide(auth);
    await this.assertCodeFree(auth.organizationId, input.code);
    const branch = await orConflict(this.store.create(auth.organizationId, input), CODE_TAKEN);
    await this.record(auth, AUDIT_ACTIONS.BRANCH_CREATED, undefined, branch);
    return branch;
  }

  async update(auth: AuthContext, id: string, input: UpdateBranch): Promise<BranchDetail> {
    const before = await this.load(auth, id);
    if (input.code !== undefined && input.code !== before.code) {
      if (before.codeLocked) {
        throw branchConflict('The code of a branch with orders cannot change', {
          reason: 'code_locked',
        });
      }
      await this.assertCodeFree(auth.organizationId, input.code);
    }
    const after = await orConflict(this.store.update(auth.organizationId, id, input), CODE_TAKEN);
    await this.record(auth, AUDIT_ACTIONS.BRANCH_UPDATED, before, after);
    return after;
  }

  /** Staff can no longer pick the branch; its orders, stock and reports stay. */
  async deactivate(auth: AuthContext, id: string): Promise<BranchDetail> {
    this.assertOrganizationWide(auth);
    const before = await this.load(auth, id);
    if (!before.isActive) {
      return before;
    }
    if ((await this.store.countActive(auth.organizationId)) <= 1) {
      throw branchConflict('The last active branch cannot stop', { reason: 'last_active' });
    }
    const openOrders = await this.store.countOpenOrders(auth.organizationId, id);
    if (openOrders > 0) {
      throw branchConflict('The branch still has open orders', {
        reason: 'open_orders',
        openOrders,
      });
    }
    const after = await this.store.setActive(auth.organizationId, id, false);
    await this.record(auth, AUDIT_ACTIONS.BRANCH_DEACTIVATED, before, after);
    return after;
  }

  async activate(auth: AuthContext, id: string): Promise<BranchDetail> {
    this.assertOrganizationWide(auth);
    const before = await this.load(auth, id);
    if (before.isActive) {
      return before;
    }
    const after = await this.store.setActive(auth.organizationId, id, true);
    await this.record(auth, AUDIT_ACTIONS.BRANCH_ACTIVATED, before, after);
    return after;
  }

  /** A branch outside the caller's scope, or of another organization, is "not found". */
  private async load(auth: AuthContext, id: string): Promise<BranchDetail> {
    const scope = branchScopeFor(auth, PERMISSIONS.BRANCH_MANAGE);
    const branch = isBranchInScope(scope, id)
      ? await this.store.find(auth.organizationId, id)
      : undefined;
    if (!branch) {
      throw branchNotFound();
    }
    return branch;
  }

  private assertOrganizationWide(auth: AuthContext): void {
    if (branchScopeFor(auth, PERMISSIONS.BRANCH_MANAGE).kind !== 'all') {
      throw organizationWideOnly();
    }
  }

  private async assertCodeFree(organizationId: string, code: string): Promise<void> {
    const taken = await this.store.findByCode(organizationId, code);
    if (taken) {
      throw branchConflict(CODE_TAKEN, {
        reason: 'code_taken',
        branch: { code: taken.code, name: taken.name },
      });
    }
  }

  private record(
    auth: AuthContext,
    action: AuditAction,
    before: BranchDetail | undefined,
    after: BranchDetail,
  ): Promise<void> {
    return this.audit.record({
      organizationId: auth.organizationId,
      branchId: after.id,
      actorId: auth.userId,
      action,
      resourceType: 'branch',
      resourceId: after.id,
      before,
      after,
    });
  }
}
