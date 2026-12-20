import { Alert, Button, Skeleton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './products.module.css';

type Props = { error?: string; retry?: () => void };
const SKELETONS = ['first', 'second', 'third'] as const;

export function ProductNotice({ error, retry }: Props): ReactNode {
  if (error) {
    return (
      <Alert
        tone="danger"
        action={
          retry ? (
            <Button size="sm" variant="secondary" onClick={retry}>
              {t('error.retry')}
            </Button>
          ) : undefined
        }
      >
        {error}
      </Alert>
    );
  }
  return (
    <div className={styles.surface} role="status" aria-label={t('products.loading')}>
      {SKELETONS.map((key) => (
        <Skeleton key={key} />
      ))}
    </div>
  );
}
