import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { LoginPage } from './LoginPage';
import { useAuth } from './use-auth';

/** Shows the app only to a signed-in user. Everyone else sees the login form. */
export function AuthGate({ children }: { children: ReactNode }): ReactNode {
  const { state } = useAuth();
  switch (state.status) {
    case 'restoring':
      return (
        <p role="status" aria-live="polite">
          {t('auth.restoring')}
        </p>
      );
    case 'anonymous':
      return <LoginPage />;
    case 'authenticated':
      return children;
    default: {
      const unreachable: never = state;
      return unreachable;
    }
  }
}
