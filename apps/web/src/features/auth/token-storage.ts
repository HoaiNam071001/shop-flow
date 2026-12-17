import { REFRESH_TOKEN_STORAGE_KEY } from './auth.constants';

/**
 * The refresh token survives a page reload so the user stays signed in. The short-lived access
 * token is never stored, it lives in memory only. Trade-off: anything that can run script on this
 * page (XSS) can read this key, so the page must not render untrusted HTML.
 */
export function readRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function saveRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
}

export function clearRefreshToken(): void {
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
}
