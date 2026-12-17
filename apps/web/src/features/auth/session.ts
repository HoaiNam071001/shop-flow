import { type AuthUser, type LoginResponse, type RefreshResponse } from '@shopflow/contracts';

import { ApiRequestError } from '@/lib/api-client';

import * as authApi from './auth-api';
import { HTTP_UNAUTHORIZED, MS_PER_SECOND, SESSION_RENEW_LOCK } from './auth.constants';
import { clearRefreshToken, readRefreshToken, saveRefreshToken } from './token-storage';

export type Session = {
  user: AuthUser;
  accessToken: string;
  /** Epoch milliseconds when the access token stops working. */
  expiresAt: number;
};

type TokenPair = Pick<RefreshResponse, 'accessToken' | 'refreshToken' | 'expiresIn'>;

function sessionOf(user: AuthUser, tokens: TokenPair): Session {
  return {
    user,
    accessToken: tokens.accessToken,
    expiresAt: Date.now() + tokens.expiresIn * MS_PER_SECOND,
  };
}

/** Keeps the new refresh token and returns the in-memory session for a fresh login. */
export function startSession(response: LoginResponse): Session {
  saveRefreshToken(response.refreshToken);
  return sessionOf(response.user, response);
}

export function hasStoredSession(): boolean {
  return readRefreshToken() !== null;
}

async function renew(): Promise<Session> {
  const stored = readRefreshToken();
  if (stored === null) {
    throw new Error('No stored session to renew');
  }
  try {
    const tokens = await authApi.refresh(stored);
    // The API rotates refresh tokens: the old one is dead the moment this call succeeds.
    saveRefreshToken(tokens.refreshToken);
    return sessionOf(await authApi.fetchMe(tokens.accessToken), tokens);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === HTTP_UNAUTHORIZED) {
      clearRefreshToken();
    }
    throw error;
  }
}

/**
 * Runs `renew` while holding a lock shared by every tab of this browser. All tabs read and write
 * the same stored refresh token, so two tabs renewing together would spend one single-use token
 * twice. Whoever waits for the lock then reads the token the other tab just stored.
 * Browsers without Web Locks run it directly; the API's short reuse grace window covers them.
 */
function renewExclusively(): Promise<Session> {
  if (typeof navigator === 'undefined' || !('locks' in navigator)) {
    return renew();
  }
  return navigator.locks.request(SESSION_RENEW_LOCK, renew);
}

let renewing: Promise<Session> | null = null;

/**
 * Renews the session. Concurrent callers in this tab share one request (React StrictMode runs
 * effects twice, and the refresh token is single use); other tabs are serialised by a lock.
 */
export function renewSession(): Promise<Session> {
  renewing ??= renewExclusively().finally(() => {
    renewing = null;
  });
  return renewing;
}

/** Forgets the session on this device and tells the API to revoke it. */
export async function endSession(): Promise<void> {
  const stored = readRefreshToken();
  clearRefreshToken();
  if (stored !== null) {
    await authApi.logout(stored);
  }
}
