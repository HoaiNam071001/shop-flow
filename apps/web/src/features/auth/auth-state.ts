import { type Session } from './session';

export type AuthState =
  { status: 'restoring' } | { status: 'anonymous' } | { status: 'authenticated'; session: Session };

export type AuthAction = { type: 'signedIn'; session: Session } | { type: 'signedOut' };

export function authReducer(_state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'signedIn':
      return { status: 'authenticated', session: action.session };
    case 'signedOut':
      return { status: 'anonymous' };
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}
