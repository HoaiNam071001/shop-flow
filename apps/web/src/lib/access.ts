import type { AuthUser, PermissionKey } from '@shopflow/contracts';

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

/** Whether a grant without a branch (the whole organization) holds the permission. */
export function holdsOrganizationWide(
  user: Pick<AuthUser, 'grants'>,
  permission: PermissionKey,
): boolean {
  return user.grants.some(
    (grant) => grant.branchId === null && grant.permissions.includes(permission),
  );
}

/** The branches for one permission; undefined means the grant is organization-wide. */
export function branchesForPermission(
  user: Pick<AuthUser, 'grants'>,
  permission: PermissionKey,
): string[] | undefined {
  if (holdsOrganizationWide(user, permission)) {
    return undefined;
  }
  return grantedBranchIds({
    grants: user.grants.filter((grant) => grant.permissions.includes(permission)),
  });
}
