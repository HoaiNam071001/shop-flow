import { STAFF_STATUS_FILTERS, type Branch, type StaffStatusFilter } from '@shopflow/contracts';
import { SearchField, SegmentedControl, Select } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './staff.module.css';

const STATUS_LABEL = {
  active: 'staff.active',
  locked: 'staff.locked',
  all: 'staff.all',
} as const satisfies Record<StaffStatusFilter, string>;

const isStatus = (value: string): value is StaffStatusFilter =>
  STAFF_STATUS_FILTERS.some((status) => status === value);

type StaffFiltersProps = {
  status: StaffStatusFilter;
  onStatus: (status: StaffStatusFilter) => void;
  branches: readonly Branch[];
  branchId: string;
  onBranch: (branchId: string) => void;
  /** Called after the user stops typing. */
  onSearch: (q: string) => void;
  count?: string;
};

export function StaffFilters(props: StaffFiltersProps): ReactNode {
  const { status, onStatus, branches, branchId, onBranch, onSearch, count } = props;
  return (
    <div className={styles.filters}>
      <div className={styles.search}>
        <SearchField
          placeholder={t('staff.search')}
          onSearch={(q) => {
            onSearch(q.trim());
          }}
        />
      </div>
      <div className={styles.branchFilter}>
        <Select
          label={t('staff.branchFilter')}
          value={branchId}
          options={[
            { value: '', label: t('staff.allBranches') },
            ...branches.map((branch) => ({ value: branch.id, label: branch.name })),
          ]}
          onChange={(event) => {
            onBranch(event.target.value);
          }}
        />
      </div>
      <SegmentedControl
        label={t('staff.statusFilter')}
        value={status}
        options={STAFF_STATUS_FILTERS.map((value) => ({ value, label: t(STATUS_LABEL[value]) }))}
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
