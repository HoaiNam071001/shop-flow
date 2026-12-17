import { type Dispatch, useEffect } from 'react';

import { type AuthAction } from './auth-state';
import { MIN_REFRESH_DELAY_MS, MS_PER_SECOND, REFRESH_LEAD_SECONDS } from './auth.constants';
import { renewSession } from './session';

function refreshDelayMs(expiresAt: number): number {
  const wait = expiresAt - Date.now() - REFRESH_LEAD_SECONDS * MS_PER_SECOND;
  return Math.max(wait, MIN_REFRESH_DELAY_MS);
}

/**
 * Renews the access token shortly before it expires, so the user is never signed out mid-shift.
 * Pass null while nobody is signed in. If renewing fails the user is signed out on this page,
 * and a stored token the API still accepts brings the session back after a reload.
 */
export function useSessionRefresh(expiresAt: number | null, dispatch: Dispatch<AuthAction>): void {
  useEffect(() => {
    if (expiresAt === null) {
      return undefined;
    }
    const timer = setTimeout(() => {
      renewSession().then(
        (session) => {
          dispatch({ type: 'signedIn', session });
        },
        () => {
          dispatch({ type: 'signedOut' });
        },
      );
    }, refreshDelayMs(expiresAt));
    return () => {
      clearTimeout(timer);
    };
  }, [expiresAt, dispatch]);
}
