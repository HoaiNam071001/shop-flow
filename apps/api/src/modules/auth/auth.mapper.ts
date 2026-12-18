import { type AuthUser } from '@shopflow/contracts';

import { type AuthContext } from './auth.types';

/**
 * The public view of a caller. Each grant carries its permission keys so the client can show only
 * the screens the user may open; every request is still checked on the server.
 */
export function toAuthUser(auth: AuthContext): AuthUser {
  return {
    id: auth.userId,
    organizationId: auth.organizationId,
    email: auth.email,
    displayName: auth.displayName,
    grants: auth.grants.map((grant) => ({
      roleKey: grant.roleKey,
      branchId: grant.branchId,
      permissions: [...grant.permissions],
    })),
  };
}
