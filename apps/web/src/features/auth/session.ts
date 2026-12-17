import { type AuthUser, type LoginResponse, type RefreshResponse } from '@shopflow/contracts';

import { ApiRequestError } from '@/lib/api-client';

import * as authApi from './auth-api';
import { HTTP_UNAUTHORIZED, MS_PER_SECOND } from './auth.constants';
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

let renewing: Promise<Session> | null = null;

/**
 * Renews the session. Concurrent callers share one request: the refresh token is single use, so
 * a second parallel call (React StrictMode runs effects twice) would look like token theft and
 * the API would revoke the whole login.
 */
export function renewSession(): Promise<Session> {
  renewing ??= renew().finally(() => {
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
