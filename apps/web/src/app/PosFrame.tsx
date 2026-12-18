import { type ReactNode } from 'react';

import { ConnectionBanner } from '@/components/ConnectionBanner';
import { UserMenu } from '@/features/auth';
import { HealthBadge, useConnection } from '@/features/health';
import { Pos } from '@/features/pos';
import { ThemeToggle } from '@/features/theme';
import { t } from '@/i18n';

import styles from './App.module.css';
import { ROUTES } from './routes';

type PosFrameProps = { route: string; token: string; userId: string; branchId: string };

/**
 * The current POS frame. The POS screens are rebuilt from their approved mocks in step 14;
 * until then they keep this simple title bar, now with the C05 connection banner.
 */
export function PosFrame({ route, token, userId, branchId }: PosFrameProps): ReactNode {
  const connection = useConnection();
  return (
    <div className={styles.shell}>
      <header className={styles.titlebar}>
        <span className={styles.logo} aria-hidden="true">
          S
        </span>
        <span className={styles.name}>{t('app.name')}</span>
        <span className={styles.spacer} />
        <a href={ROUTES.workspace}>{t('shell.switchWorkspace')}</a>
        <UserMenu />
        <ThemeToggle />
      </header>
      {connection.lost ? <ConnectionBanner onRetry={connection.retry} /> : null}
      <main className={styles.main}>
        <Pos route={route} token={token} userId={userId} branchId={branchId} />
      </main>
      <footer className={styles.statusbar}>
        <span>{t('health.label')}</span>
        <HealthBadge />
      </footer>
    </div>
  );
}
