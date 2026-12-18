import { type Dispatch, useEffect } from 'react';

import { type AuthAction, type AuthState } from './auth-state';
import { hasStoredSession, renewSession } from './session';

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
      } catch {
        // renewSession clears a token the API rejected: that user signs in again. A token that is
        // still stored means the server was out of reach, so keep it and offer a retry.
        if (!cancelled) {
          dispatch({ type: hasStoredSession() ? 'unreachable' : 'signedOut' });
        }
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [status, dispatch]);
}
