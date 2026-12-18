import { type LoginResponse } from '@shopflow/contracts';
import { createContext } from 'react';

import { type AuthState } from './auth-state';

export type AuthContextValue = {
  state: AuthState;
  signIn: (response: LoginResponse) => void;
  /** Signs out on this device at once, then asks the API to revoke the session. */
  signOut: () => Promise<void>;
  /** Tries again to restore a stored session after the server was out of reach. */
  retry: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
