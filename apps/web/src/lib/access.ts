import type { AuthUser } from '@shopflow/contracts';

/**
 * Permission keys the user holds in one branch: organization-wide grants plus that branch's
 * grants. Only for showing or hiding screens; the API checks every request itself.
 */
export function permissionsIn(
  user: Pick<AuthUser, 'grants'>,
  branchId: string,
): ReadonlySet<string> {
  return new Set(
    user.grants
      .filter((grant) => grant.branchId === null || grant.branchId === branchId)
      .flatMap((grant) => grant.permissions),
  );
}

/** Branch ids named by the user's grants. Organization-wide grants name none. */
export function grantedBranchIds(user: Pick<AuthUser, 'grants'>): string[] {
  return [...new Set(user.grants.flatMap((grant) => (grant.branchId ? [grant.branchId] : [])))];
}
