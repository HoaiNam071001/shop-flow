import { z } from 'zod';

import { PASSWORD_MAX_LENGTH } from './auth';
import { cursorQuerySchema, pageSchema } from './pagination';

/** A40 Nhân viên: accounts, the roles they hold and where, and their life cycle. */

export const STAFF_NAME_MAX_LENGTH = 80;
export const STAFF_EMAIL_MAX_LENGTH = 254;
export const STAFF_SEARCH_MAX_LENGTH = 80;
/** Staff accounts are set by an admin, so the floor is higher than the login form's. */
export const STAFF_PASSWORD_MIN_LENGTH = 12;
export const MAX_STAFF_GRANTS = 20;
export const STAFF_STATUSES = ['active', 'locked'] as const;
export const STAFF_STATUS_FILTERS = ['active', 'locked', 'all'] as const;

const id = z.string().uuid();
const name = z.string().trim().min(1).max(STAFF_NAME_MAX_LENGTH);
export const passwordSchema = z.string().min(STAFF_PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

/** One role for one scope: a branch, or `null` for the whole organization. */
export const staffGrantInputSchema = z.object({ roleId: id, branchId: id.nullable() }).strict();

const grants = z
  .array(staffGrantInputSchema)
  .max(MAX_STAFF_GRANTS)
  .refine(
    (list) =>
      new Set(list.map((grant) => `${grant.roleId}|${grant.branchId ?? ''}`)).size === list.length,
    { message: 'Duplicate role for the same scope' },
  );

export const createStaffSchema = z
  .object({
    name,
    email: z.string().trim().max(STAFF_EMAIL_MAX_LENGTH).email(),
    password: passwordSchema,
    grants,
  })
  .strict();

/** The email is the login and cannot change. */
export const updateStaffSchema = z.object({ name, grants }).partial().strict();

export const resetPasswordSchema = z.object({ password: passwordSchema }).strict();

export const staffGrantSchema = z.object({
  roleId: id,
  roleName: z.string(),
  branchId: id.nullable(),
  branchName: z.string().nullable(),
});

export const staffSchema = z.object({
  id,
  name: z.string(),
  email: z.string(),
  status: z.enum(STAFF_STATUSES),
  grants: z.array(staffGrantSchema),
});

export const staffQuerySchema = cursorQuerySchema.extend({
  cursor: id.optional(),
  status: z.enum(STAFF_STATUS_FILTERS).default('active'),
  /** Staff with a role in this branch or in the whole organization. */
  branchId: id.optional(),
  q: z.string().trim().max(STAFF_SEARCH_MAX_LENGTH).optional(),
});

export const staffPageSchema = pageSchema(staffSchema);

/** `details` of a CONFLICT error from the staff endpoints, so the screen can say what to fix. */
export const staffConflictSchema = z.discriminatedUnion('reason', [
  z.object({ reason: z.literal('email_taken'), staff: z.object({ name: z.string() }) }),
  z.object({ reason: z.literal('last_owner') }),
  z.object({ reason: z.literal('self_lock') }),
]);

export type StaffStatus = (typeof STAFF_STATUSES)[number];
export type StaffStatusFilter = (typeof STAFF_STATUS_FILTERS)[number];
export type StaffGrantInput = z.infer<typeof staffGrantInputSchema>;
export type CreateStaff = z.infer<typeof createStaffSchema>;
export type UpdateStaff = z.infer<typeof updateStaffSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;
export type StaffGrant = z.infer<typeof staffGrantSchema>;
export type Staff = z.infer<typeof staffSchema>;
export type StaffQuery = z.infer<typeof staffQuerySchema>;
export type StaffConflict = z.infer<typeof staffConflictSchema>;
