import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const idSchema = z.string().uuid();
const emailSchema = z.string().email();
const tokenSchema = z.string().regex(/^\S+$/);

const grantSchema = z
  .object({
    roleKey: z.string().regex(/\S/),
    // A null branch grants organization-wide access.
    branchId: idSchema.nullable(),
  })
  .strict();

export const authUserSchema = z
  .object({
    id: idSchema,
    organizationId: idSchema,
    email: emailSchema,
    displayName: z.string().regex(/\S/),
    grants: z.array(grantSchema),
  })
  .strict();

export const loginRequestSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH),
  })
  .strict();

export const refreshRequestSchema = z.object({ refreshToken: tokenSchema }).strict();

export const refreshResponseSchema = refreshRequestSchema.extend({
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
