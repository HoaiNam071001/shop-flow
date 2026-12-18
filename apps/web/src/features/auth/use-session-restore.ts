import { type Dispatch, useEffect } from 'react';

import { ApiRequestError } from '@/lib/api-client';

import { type AuthAction, type AuthState } from './auth-state';
import { renewSession } from './session';
import { clearRefreshToken } from './token-storage';

const HTTP_SERVER_ERROR = 500;

/**
 * Only an outage is worth waiting for: the server could not be reached (fetch rejects with a
 * TypeError) or answered with a 5xx. Anything else (a rejected token, a malformed answer) will not
 * fix itself, so the user signs in again.
 */
export function isOutage(error: unknown): boolean {
  if (error instanceof ApiRequestError) {
    return error.status >= HTTP_SERVER_ERROR;
  }
  return error instanceof TypeError;
}

/** After a page reload: trades the stored refresh token for a fresh session. */
export function useSessionRestore(
  status: AuthState['status'],
  dispatch: Dispatch<AuthAction>,
): void {
  useEffect(() => {
    if (status !== 'restoring') {
      return undefined;
    }
    let cancelled = false;
    async function restore(): Promise<void> {
      try {
        const session = await renewSession();
        if (!cancelled) {
          dispatch({ type: 'signedIn', session });
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        if (isOutage(error)) {
          // Keep the stored token: the offline page retries with it.
          dispatch({ type: 'unreachable' });
          return;
        }
        clearRefreshToken();
        dispatch({ type: 'signedOut' });
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [status, dispatch]);
}
