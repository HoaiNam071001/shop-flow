import { type Request } from 'express';

import { type RateLimitRule } from '@/common/rate-limit';

const SECONDS_PER_MINUTE = 60;
const LOGIN_WINDOW_MINUTES = 5;
const LOGIN_WINDOW_SECONDS = LOGIN_WINDOW_MINUTES * SECONDS_PER_MINUTE;
/** All logins from one address: roomy enough for a shop's shared Wi-Fi at opening time. */
const LOGIN_PER_IP_LIMIT = 30;
/** One address trying one account: a person mistyping, not a guessing script. */
const LOGIN_PER_ACCOUNT_LIMIT = 8;
const REFRESH_WINDOW_SECONDS = SECONDS_PER_MINUTE;
const REFRESH_PER_IP_LIMIT = 60;

const clientAddress = (request: Request): string => request.ip ?? 'unknown';

function emailOf(request: Request): string | null {
  const body: unknown = request.body;
  if (typeof body !== 'object' || body === null || !('email' in body)) {
    return null;
  }
  return typeof body.email === 'string' ? body.email.trim().toLowerCase() : null;
}

function accountKey(request: Request): string | null {
  const email = emailOf(request);
  return email === null ? null : `${clientAddress(request)}|${email}`;
}

/**
 * The account rule is keyed by address AND email on purpose: keyed by email alone, anybody could
 * lock a real user out of signing in just by spamming that user's address.
 */
export const LOGIN_RATE_LIMITS: RateLimitRule[] = [
  {
    name: 'login:ip',
    limit: LOGIN_PER_IP_LIMIT,
    windowSeconds: LOGIN_WINDOW_SECONDS,
    keyOf: clientAddress,
  },
  {
    name: 'login:account',
    limit: LOGIN_PER_ACCOUNT_LIMIT,
    windowSeconds: LOGIN_WINDOW_SECONDS,
    keyOf: accountKey,
  },
];

export const REFRESH_RATE_LIMITS: RateLimitRule[] = [
  {
    name: 'refresh:ip',
    limit: REFRESH_PER_IP_LIMIT,
    windowSeconds: REFRESH_WINDOW_SECONDS,
    keyOf: clientAddress,
  },
];
