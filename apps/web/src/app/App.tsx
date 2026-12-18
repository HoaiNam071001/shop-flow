import { type ReactNode } from 'react';

import { useAuth } from '@/features/auth';

import { SignedIn } from './SignedIn';

/** Renders behind AuthGate: only a signed-in user gets here. */
export function App(): ReactNode {
  const { state } = useAuth();
  if (state.status !== 'authenticated') {
    return null;
  }
  return <SignedIn key={state.session.user.id} session={state.session} />;
}
