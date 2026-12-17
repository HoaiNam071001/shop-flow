import { Button } from '@shopflow/ui';
import { useMutation } from '@tanstack/react-query';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './UserMenu.module.css';
import { useAuth } from './use-auth';

/** Name of the signed-in user and the sign-out button. Renders nothing when nobody is signed in. */
export function UserMenu(): ReactNode {
  const { state, signOut } = useAuth();
  const logout = useMutation({ mutationFn: signOut });
  if (state.status !== 'authenticated') {
    return null;
  }
  return (
    <div className={styles.menu}>
      <span className={styles.name}>{state.session.user.displayName}</span>
      <Button
        variant="ghost"
        size="sm"
        loading={logout.isPending}
        onClick={() => {
          logout.mutate();
        }}
      >
        {t('auth.logout')}
      </Button>
    </div>
  );
}
