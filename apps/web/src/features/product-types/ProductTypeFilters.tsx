import { SearchField, SegmentedControl } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './product-types.module.css';
import { STATUSES, type ProductTypesScreenState, type Status } from './use-product-types-screen';

type Props = { state: ProductTypesScreenState; count?: string };

const statuses: Status[] = ['active', 'off', 'all'];

export function ProductTypeFilters({ state, count }: Props): ReactNode {
  return (
    <div className={styles.filters}>
      <div className={styles.search}>
        <SearchField placeholder={t('productTypes.search')} onSearch={state.setQ} />
      </div>
      <SegmentedControl
        label={t('productTypes.status')}
        value={state.status}
        options={statuses.map((value) => ({ value, label: t(STATUSES[value].label) }))}
        onChange={(value) => {
          const status = statuses.find((item) => item === value);
          if (status) {
            state.setStatus(status);
          }
        }}
      />
      <span className={styles.hint}>{t('productTypes.scope')}</span>
      <span className={styles.spacer} />
      <span className={styles.hint} role="status">
        {count}
      </span>
    </div>
  );
}
