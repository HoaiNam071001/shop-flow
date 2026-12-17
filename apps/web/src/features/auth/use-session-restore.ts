import { type Dispatch, useEffect } from 'react';

import { type AuthAction, type AuthState } from './auth-state';
import { renewSession } from './session';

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
        // Expired, revoked or unreachable: the user signs in again. A token the API rejected was
        // already cleared by renewSession.
        if (!cancelled) {
          dispatch({ type: 'signedOut' });
        }
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [status, dispatch]);
}
