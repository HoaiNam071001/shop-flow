import { Alert, Button, Skeleton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import styles from './price-books.module.css';

type Props = { loading?: boolean; error?: MessageKey; retry?: () => void };

export function PriceLoadState({ loading, error, retry }: Props): ReactNode {
  if (loading) {
    return (
      <div className={styles.surface} role="status" aria-label={t('prices.loading')}>
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }
  return error ? (
    <Alert tone="danger">
      <div className={styles.heading}>
        {t(error)}
        {retry && (
          <Button size="sm" variant="secondary" onClick={retry}>
            {t('prices.retry')}
          </Button>
        )}
      </div>
    </Alert>
  ) : null;
}
