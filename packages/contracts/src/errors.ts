import { z } from 'zod';

/** Stable error codes shared by API and clients. Never rename a code once released. */
export const ERROR_CODES = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  AUTH_INVALID_CREDENTIALS: 'AUTH_INVALID_CREDENTIALS',
  AUTH_TOKEN_INVALID: 'AUTH_TOKEN_INVALID',
  AUTH_TOKEN_EXPIRED: 'AUTH_TOKEN_EXPIRED',
  AUTH_TOKEN_REVOKED: 'AUTH_TOKEN_REVOKED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  CATEGORY_DEPTH_EXCEEDED: 'CATEGORY_DEPTH_EXCEEDED',
  CATEGORY_CYCLE: 'CATEGORY_CYCLE',
  CATEGORY_LIMIT_REACHED: 'CATEGORY_LIMIT_REACHED',
  CATEGORY_DUPLICATE_NAME: 'CATEGORY_DUPLICATE_NAME',
  PRODUCT_SCOPE_BRANCH_INVALID: 'PRODUCT_SCOPE_BRANCH_INVALID',
  ORDER_VERSION_CONFLICT: 'ORDER_VERSION_CONFLICT',
  ORDER_STEP_DISABLED: 'ORDER_STEP_DISABLED',
  RATE_LIMITED: 'RATE_LIMITED',
  BAD_REQUEST: 'BAD_REQUEST',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

const errorCodeValues = Object.values(ERROR_CODES) as [ErrorCode, ...ErrorCode[]];

export const errorCodeSchema = z.enum(errorCodeValues);

/** Error envelope returned by every API endpoint: `{ error: { code, message, details, requestId } }`. */
export const errorResponseSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
