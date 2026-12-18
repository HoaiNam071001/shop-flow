import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const idSchema = z.string().uuid();
const emailSchema = z.string().email();
export const TOKEN_MAX_LENGTH = 2048;
const tokenSchema = z.string().max(TOKEN_MAX_LENGTH).regex(/^\S+$/);

// Response schemas are NOT strict: a client must keep working when the server adds a field.
// Request schemas stay strict so a typo in a body is rejected instead of silently ignored.
const grantSchema = z.object({
  roleKey: z.string().regex(/\S/),
  // A null branch grants organization-wide access.
  branchId: idSchema.nullable(),
  // Permission keys the role carries. Plain strings, not the enum: a server that adds a permission
  // must not break an older client. The client only uses them to show or hide screens; the API
  // still checks every request.
  permissions: z.array(z.string().regex(/\S/)).default([]),
});

export const authUserSchema = z.object({
  id: idSchema,
  organizationId: idSchema,
  email: emailSchema,
  displayName: z.string().regex(/\S/),
  grants: z.array(grantSchema),
});

export const loginRequestSchema = z
  .object({
    email: emailSchema,
    // Only a sanity range. The minimum length is a rule for CHOOSING a password, not for typing
    // one: a stricter check here would answer 400 for a short wrong guess and 401 for a long one,
    // and would lock out anyone whose password predates the policy.
    password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
  })
  .strict();

export const refreshRequestSchema = z.object({ refreshToken: tokenSchema }).strict();

export const refreshResponseSchema = z.object({
  refreshToken: tokenSchema,
  accessToken: tokenSchema,
  /** Access token lifetime in seconds. */
  expiresIn: z.number().int().positive().safe(),
});

export const loginResponseSchema = refreshResponseSchema.extend({ user: authUserSchema });

export type AuthUser = z.infer<typeof authUserSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;
export type RefreshResponse = z.infer<typeof refreshResponseSchema>;
