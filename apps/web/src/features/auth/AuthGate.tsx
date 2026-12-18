import { type ReactNode } from 'react';

import { OfflinePage } from '@/components/OfflinePage';
import { t } from '@/i18n';

import { LoginPage } from './LoginPage';
import { useAuth } from './use-auth';
import { useSignOutAction } from './use-sign-out-action';

type AuthGateProps = {
  children: ReactNode;
  /** Tools pinned to the corner of the sign-in and offline pages, such as the theme toggle. */
  corner?: ReactNode;
};

/** Shows the app only to a signed-in user. Everyone else sees the login form. */
export function AuthGate({ children, corner }: AuthGateProps): ReactNode {
  const { state, retry } = useAuth();
  const signOut = useSignOutAction();
  switch (state.status) {
    case 'restoring':
      return (
        <p role="status" aria-live="polite">
          {t('auth.restoring')}
        </p>
      );
    case 'unreachable':
      return <OfflinePage onRetry={retry} onSignIn={signOut} corner={corner} />;
    case 'anonymous':
      return <LoginPage corner={corner} />;
    case 'authenticated':
      return children;
    default: {
      const unreachable: never = state;
      return unreachable;
    }
  }
}
