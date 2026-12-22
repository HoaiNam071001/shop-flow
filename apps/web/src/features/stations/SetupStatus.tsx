import { Alert, Button, Skeleton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './stations.module.css';
import type { StationsScreenState } from './use-stations-screen';

const SKELETON_ROWS = ['first', 'second', 'third'] as const;

/** Loading and load-error states of the setup query. */
export function SetupStatus({ query }: { query: StationsScreenState['setup'] }): ReactNode {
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
        {t('stations.loadError')}
      </Alert>
    );
  }
  return (
    <div className={styles.loading} role="status" aria-label={t('stations.loading')}>
      {SKELETON_ROWS.map((row) => (
        <Skeleton key={row} />
      ))}
    </div>
  );
}
