import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './price-books.module.css';

type Props = { available: boolean; pending: boolean; more: () => void };

export function PriceMore({ available, pending, more }: Props): ReactNode {
  return (
    available && (
      <div className={styles.more}>
        <Button size="sm" variant="secondary" disabled={pending} onClick={more}>
          {t('prices.more')}
        </Button>
      </div>
    )
  );
}
