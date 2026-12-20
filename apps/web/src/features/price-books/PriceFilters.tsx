import {
  PRICE_BOOK_NAME_MAX_LENGTH,
  COMMON_PRICE_SCOPE,
  PRICE_BOOK_STATUSES,
} from '@shopflow/contracts';
import { Dropdown, SegmentedControl, TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { branchOptions, priceLinks, type PriceBookAccess } from './price-book-access';
import styles from './price-books.module.css';
import { ALL_PRICE_SCOPES, type usePriceFilter } from './price-filter';

type Props = { access: PriceBookAccess; filter: ReturnType<typeof usePriceFilter> };
const statusOptions = [
  { value: ALL_PRICE_SCOPES, label: t('prices.all') },
  ...PRICE_BOOK_STATUSES.map((value) => ({ value, label: t(`prices.${value}`) })),
];
export function PriceFilters({ access, filter }: Props): ReactNode {
  return (
    <div className={styles.surface}>
      <div className={styles.filters}>
        <TextField
          type="search"
          label={t('prices.name')}
          placeholder={t('prices.search')}
          maxLength={PRICE_BOOK_NAME_MAX_LENGTH}
          value={filter.search}
          onChange={(event) => {
            filter.setSearch(event.currentTarget.value);
          }}
        />
        <Dropdown
          label={t('prices.branch')}
          manage={priceLinks.branches}
          options={[
            { value: ALL_PRICE_SCOPES, label: t('prices.allScopes') },
            { value: COMMON_PRICE_SCOPE, label: t('prices.common') },
            ...branchOptions(access, 'read'),
          ]}
          value={filter.branch}
          onChange={filter.setBranch}
        />
        <div className={styles.status}>
          <span className="sf-label">{t('prices.status')}</span>
          <SegmentedControl
            label={t('prices.status')}
            options={statusOptions}
            value={filter.status}
            onChange={filter.setStatus}
            size="lg"
          />
        </div>
      </div>
    </div>
  );
}
