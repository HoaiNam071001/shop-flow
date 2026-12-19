import { BRANCH_STATUSES, type BranchStatusFilter } from '@shopflow/contracts';
import { SearchField, SegmentedControl } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './branches.module.css';

const STATUS_LABEL = {
  active: 'branches.active',
  inactive: 'branches.inactive',
  all: 'branches.all',
} as const satisfies Record<BranchStatusFilter, string>;

const isStatus = (value: string): value is BranchStatusFilter =>
  BRANCH_STATUSES.some((status) => status === value);

type BranchFiltersProps = {
  status: BranchStatusFilter;
  onStatus: (status: BranchStatusFilter) => void;
  /** Called after the user stops typing. */
  onSearch: (q: string) => void;
  count?: string;
};

export function BranchFilters({
  status,
  onStatus,
  onSearch,
  count,
}: BranchFiltersProps): ReactNode {
  return (
    <div className={styles.filters}>
      <div className={styles.search}>
        <SearchField
          placeholder={t('branches.search')}
          onSearch={(q) => {
            onSearch(q.trim());
          }}
        />
      </div>
      <SegmentedControl
        label={t('branches.statusFilter')}
        value={status}
        options={BRANCH_STATUSES.map((value) => ({ value, label: t(STATUS_LABEL[value]) }))}
        onChange={(value) => {
          if (isStatus(value)) {
            onStatus(value);
          }
        }}
      />
      <span className={styles.spacer} />
      <span className={styles.count} role="status">
        {count}
      </span>
    </div>
  );
}
