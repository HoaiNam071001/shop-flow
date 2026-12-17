import { type Dispatch, useEffect } from 'react';

import { type AuthAction } from './auth-state';
import {
  MIN_REFRESH_DELAY_MS,
  MS_PER_SECOND,
  REFRESH_LEAD_SECONDS,
  REFRESH_RETRY_BASE_MS,
  REFRESH_RETRY_MAX_MS,
} from './auth.constants';
import { hasStoredSession, renewSession } from './session';

function refreshDelayMs(expiresAt: number): number {
  const wait = expiresAt - Date.now() - REFRESH_LEAD_SECONDS * MS_PER_SECOND;
  return Math.max(wait, MIN_REFRESH_DELAY_MS);
}

function retryDelayMs(failures: number): number {
  return Math.min(REFRESH_RETRY_BASE_MS * 2 ** (failures - 1), REFRESH_RETRY_MAX_MS);
}

/**
 * Renews the access token shortly before it expires, so the user is never signed out mid-shift.
 * Pass null while nobody is signed in.
 *
 * The user is signed out only when the API rejected the refresh token (the stored token is then
 * gone). A network blip or a 5xx keeps the session and retries with a growing delay, so a
 * cashier is not thrown out of a shift by a Wi-Fi drop.
 */
export function useSessionRefresh(expiresAt: number | null, dispatch: Dispatch<AuthAction>): void {
  useEffect(() => {
    if (expiresAt === null) {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let failures = 0;

    const attempt = (): void => {
      renewSession().then(
        (session) => {
          dispatch({ type: 'signedIn', session });
        },
        () => {
          if (cancelled) {
            return;
          }
          if (!hasStoredSession()) {
            dispatch({ type: 'signedOut' });
            return;
          }
          failures += 1;
          timer = setTimeout(attempt, retryDelayMs(failures));
        },
      );
    };

    timer = setTimeout(attempt, refreshDelayMs(expiresAt));
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [expiresAt, dispatch]);
}
