import { z } from 'zod';

import { cursorQuerySchema, pageSchema } from './pagination';
import { PERMISSIONS, permissionKeySchema } from './permissions';

/** A41 Role và permission. Roles are data: a permission set with a name. */

export const ROLE_NAME_MAX_LENGTH = 60;
export const PERMISSION_COUNT = Object.keys(PERMISSIONS).length;

const id = z.string().uuid();
const name = z.string().trim().min(1).max(ROLE_NAME_MAX_LENGTH);

export const roleSchema = z.object({
  id,
  key: z.string(),
  name: z.string(),
  /** Default roles (`isSystem`) can change permissions but not name, and cannot be deleted. */
  isSystem: z.boolean(),
  /** People holding the role in at least one scope. */
  userCount: z.number().int(),
  /** Every permission the role grants, inherited ones included. */
  permissions: z.array(permissionKeySchema),
  /** Keys of the roles a default role inherits from. Always empty for a custom role. */
  inherits: z.array(z.string()),
});

export const rolePageSchema = pageSchema(roleSchema);
export const roleQuerySchema = cursorQuerySchema.extend({ cursor: id.optional() });

export const createRoleSchema = z
  .object({
    name,
    /** Start from a copy of this role's permissions; null starts empty. */
    copyFromRoleId: id.nullable().default(null),
  })
  .strict();

export const updateRoleSchema = z
  .object({
    name,
    permissions: z.array(permissionKeySchema).max(PERMISSION_COUNT),
  })
  .partial()
  .strict();

/** `details` of a CONFLICT error from the role endpoints. */
export const roleConflictSchema = z.discriminatedUnion('reason', [
  z.object({ reason: z.literal('name_taken') }),
  z.object({ reason: z.literal('system_role') }),
  /** The owner role must keep the permissions that manage staff and roles. */
  z.object({ reason: z.literal('owner_locked') }),
  z.object({ reason: z.literal('in_use'), userCount: z.number().int() }),
]);

export type Role = z.infer<typeof roleSchema>;
export type RoleQuery = z.infer<typeof roleQuerySchema>;
export type CreateRole = z.infer<typeof createRoleSchema>;
export type UpdateRole = z.infer<typeof updateRoleSchema>;
export type RoleConflict = z.infer<typeof roleConflictSchema>;
