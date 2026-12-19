import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type PermissionKey } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { type AuthContext, type BranchScope } from './auth.types';

/**
 * Whether the caller holds the permission. With a `branchId`, only grants covering that branch
 * count (an organization-wide grant covers every branch). Without one, any grant counts.
 */
export function hasPermission(
  auth: AuthContext,
  permission: PermissionKey,
  branchId?: string,
): boolean {
  return auth.grants.some(
    (grant) =>
      grant.permissions.includes(permission) &&
      (branchId === undefined || grant.branchId === null || grant.branchId === branchId),
  );
}

/**
 * The branches a query must be limited to for this permission. Repositories use it to build the
 * `branch_id` filter, so no query forgets the caller's scope. An empty list means "nothing".
 */
export function branchScopeFor(auth: AuthContext, permission: PermissionKey): BranchScope {
  const granting = auth.grants.filter((grant) => grant.permissions.includes(permission));
  if (granting.some((grant) => grant.branchId === null)) {
    return { kind: 'all' };
  }
  const branchIds = new Set<string>();
  for (const grant of granting) {
    if (grant.branchId !== null) {
      branchIds.add(grant.branchId);
    }
  }
  return { kind: 'branches', branchIds: [...branchIds] };
}

/** Whether a record in `branchId` is inside the scope. Use it for resource ownership checks. */
export function isBranchInScope(scope: BranchScope, branchId: string): boolean {
  return scope.kind === 'all' || scope.branchIds.includes(branchId);
}

/** Whether the caller holds the permission for the whole organization, not only some branches. */
export function isOrganizationWide(auth: AuthContext, permission: PermissionKey): boolean {
  return branchScopeFor(auth, permission).kind === 'all';
}

/** For actions on organization-level data (accounts, roles): a branch-only grant is not enough. */
export function assertOrganizationWide(auth: AuthContext, permission: PermissionKey): void {
  if (!isOrganizationWide(auth, permission)) {
    throw new AppError(ERROR_CODES.FORBIDDEN, 'Only an organization-wide manager can do this', {
      status: HttpStatus.FORBIDDEN,
    });
  }
}
