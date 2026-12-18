import type { Branch } from '@shopflow/contracts';
import { Alert, Button } from '@shopflow/ui';
import type { UseQueryResult } from '@tanstack/react-query';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './workspace.module.css';

/** Loading, failure and "no branch yet" states of the C02 branch list. Null once there is a list. */
export function BranchesStatus({ query }: { query: UseQueryResult<Branch[]> }): ReactNode {
  if (query.isPending) {
    return (
      <p className={styles.empty} role="status">
        {t('loading')}
      </p>
    );
  }
  if (query.isError) {
    return (
      <Alert
        tone="danger"
        action={
          <Button
            size="sm"
            onClick={() => {
              void query.refetch();
            }}
          >
            {t('error.retry')}
          </Button>
        }
      >
        {t('workspace.loadError')}
      </Alert>
    );
  }
  return query.data.length === 0 ? <Alert tone="warning">{t('workspace.noBranch')}</Alert> : null;
}
