import { ERROR_CODES, type ErrorCode } from '@shopflow/contracts';

import { type MessageKey } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

/** Codes with their own text. Every other code falls back to the generic message. */
const LOGIN_ERROR_KEYS: Partial<Record<ErrorCode, MessageKey>> = {
  [ERROR_CODES.AUTH_INVALID_CREDENTIALS]: 'auth.error.invalidCredentials',
  [ERROR_CODES.RATE_LIMITED]: 'auth.error.rateLimited',
};

/** Picks the user-facing text for a failed sign-in. Never shows server or network internals. */
export function loginErrorKey(error: unknown): MessageKey {
  if (!(error instanceof ApiRequestError)) {
    // fetch itself failed: offline, DNS, CORS, server down.
    return 'auth.error.network';
  }
  return (error.code && LOGIN_ERROR_KEYS[error.code]) ?? 'auth.error.generic';
}
