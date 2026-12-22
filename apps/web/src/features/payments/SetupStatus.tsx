import { Alert, Button, Skeleton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

const SKELETON_ROWS = ['first', 'second', 'third'] as const;

/** Loading and load-error states of the payment setup query. */
export function SetupStatus({ query }: { query: PaymentsScreenState['setup'] }): ReactNode {
  if (query.isError) {
    return (
      <Alert
        tone="danger"
        action={
          <Button
            size="lg"
            variant="secondary"
            disabled={query.isFetching}
            onClick={() => {
              void query.refetch();
            }}
          >
            {t('error.retry')}
          </Button>
        }
      >
        {t('payments.loadError')}
      </Alert>
    );
  }
  return (
    <div className={styles.loading} role="status" aria-label={t('payments.loading')}>
      {SKELETON_ROWS.map((row) => (
        <Skeleton key={row} />
      ))}
    </div>
  );
}
