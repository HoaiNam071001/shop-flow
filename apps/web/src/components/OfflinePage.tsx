import { Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { CenterCard } from './CenterCard';
import styles from './StatusPages.module.css';
import { useCountdown } from './use-countdown';
import { useOnline } from './use-online';

/** Seconds between automatic retries, as approved in the C05 mock. */
export const RETRY_SECONDS = 10;

type OfflinePageProps = {
  onRetry: () => void;
  /** Gives up on the stored session and shows the sign-in form. */
  onSignIn: () => void;
  corner?: ReactNode;
};

/** C05: the app cannot load because the server is out of reach. Retries on its own. */
export function OfflinePage({ onRetry, onSignIn, corner }: OfflinePageProps): ReactNode {
  const left = useCountdown(RETRY_SECONDS, onRetry);
  useOnline(onRetry);
  return (
    <CenterCard title={t('error.offline.title')} corner={corner}>
      <p className={styles.message}>{t('error.offline.message')}</p>
      <div className={styles.actions}>
        <Button variant="primary" block onClick={onRetry}>
          {t('error.retry')}
        </Button>
        <Button block onClick={onSignIn}>
          {t('error.signInAgain')}
        </Button>
        <p className={styles.timer} role="timer">
          {tf('error.retryIn', { seconds: left })}
        </p>
      </div>
    </CenterCard>
  );
}
