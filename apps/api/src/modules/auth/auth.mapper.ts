import { PERMISSIONS, type AuthUser } from '@shopflow/contracts';

import { hasPermission } from './access-control';
import { type AuthContext } from './auth.types';

/** The public view of a caller. Permissions stay server-side; the client only sees role grants. */
export function toAuthUser(auth: AuthContext): AuthUser {
  return {
    id: auth.userId,
    organizationId: auth.organizationId,
    email: auth.email,
    displayName: auth.displayName,
    canManageCatalog: hasPermission(auth, PERMISSIONS.CATALOG_MANAGE),
    grants: auth.grants.map((grant) => ({ roleKey: grant.roleKey, branchId: grant.branchId })),
  };
}
