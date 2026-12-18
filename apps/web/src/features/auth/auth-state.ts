import { type Session } from './session';

export type AuthState =
  | { status: 'restoring' }
  /** A session is stored but the server could not be reached to restore it. */
  | { status: 'unreachable' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; session: Session };

export type AuthAction =
  | { type: 'signedIn'; session: Session }
  | { type: 'signedOut' }
  | { type: 'unreachable' }
  | { type: 'retry' };

export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'signedIn':
      return { status: 'authenticated', session: action.session };
    case 'signedOut':
      return { status: 'anonymous' };
    case 'unreachable':
      return { status: 'unreachable' };
    case 'retry':
      return state.status === 'unreachable' ? { status: 'restoring' } : state;
    default: {
      const unreachable: never = action;
      return unreachable;
    }
  }
}
