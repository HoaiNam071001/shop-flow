import { Alert, Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './StatusPages.module.css';

/** C05: shown on top of a working screen (POS mid-shift) while the server is out of reach. */
export function ConnectionBanner({ onRetry }: { onRetry: () => void }): ReactNode {
  return (
    <div className={styles.banner}>
      <Alert
        tone="danger"
        action={
          <Button size="sm" onClick={onRetry}>
            {t('error.retry')}
          </Button>
        }
      >
        {t('error.banner')}
      </Alert>
    </div>
  );
}
