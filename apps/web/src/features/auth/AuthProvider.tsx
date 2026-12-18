import { type LoginResponse } from '@shopflow/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useCallback, useEffect, useMemo, useReducer } from 'react';

import { AuthContext, type AuthContextValue } from './auth-context';
import { authReducer, type AuthState } from './auth-state';
import { endSession, hasStoredSession, startSession } from './session';
import { useSessionRefresh } from './use-session-refresh';
import { isOutage, useSessionRestore } from './use-session-restore';

type AuthProviderProps = {
  children: ReactNode;
  /** Starts in this state instead of reading storage. For tests and previews. */
  initialState?: AuthState;
};

function initialAuthState(given: AuthState | undefined): AuthState {
  if (given) {
    return given;
  }
  return hasStoredSession() ? { status: 'restoring' } : { status: 'anonymous' };
}

export function AuthProvider({ children, initialState }: AuthProviderProps): ReactNode {
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(authReducer, initialState, initialAuthState);

  useSessionRestore(state.status, dispatch);
  useSessionRefresh(state.status === 'authenticated' ? state.session.expiresAt : null, dispatch);

  // Cached server data belongs to the previous user. Clear it however the session ended: an
  // explicit sign-out, a rejected refresh token, or a failed restore.
  useEffect(() => {
    if (state.status === 'anonymous') {
      queryClient.clear();
    }
  }, [state.status, queryClient]);

  const signIn = useCallback((response: LoginResponse) => {
    dispatch({ type: 'signedIn', session: startSession(response) });
  }, []);

  const signOut = useCallback(async () => {
    dispatch({ type: 'signedOut' });
    try {
      await endSession();
    } catch (error) {
      // The token is already gone from this device. During an outage the API cannot be told;
      // its refresh token then simply expires. Any other failure is a fault worth surfacing.
      if (!isOutage(error)) {
        throw error;
      }
    }
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: 'retry' });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ state, signIn, signOut, retry }),
    [state, signIn, signOut, retry],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
