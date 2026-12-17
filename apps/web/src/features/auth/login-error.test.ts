import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';

import { ApiRequestError } from '@/lib/api-client';

import { loginErrorKey } from './login-error';

describe('loginErrorKey', () => {
  it.each([
    ['a failed fetch', new TypeError('Failed to fetch'), 'auth.error.network'],
    ['a response that fails validation', new ZodError([]), 'auth.error.generic'],
    ['an unknown server error', new ApiRequestError(500), 'auth.error.generic'],
    [
      'wrong credentials',
      new ApiRequestError(401, 'AUTH_INVALID_CREDENTIALS'),
      'auth.error.invalidCredentials',
    ],
    ['rate limiting', new ApiRequestError(429, 'RATE_LIMITED'), 'auth.error.rateLimited'],
  ])('when the failure is %s then it maps to %s', (_name, error, key) => {
    expect(loginErrorKey(error)).toBe(key);
  });
});
