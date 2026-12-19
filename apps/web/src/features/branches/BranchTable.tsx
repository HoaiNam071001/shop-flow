import { type BranchDetail } from '@shopflow/contracts';
import { Badge, Table, type TableColumn } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';
import { cx } from '@/lib/cx';

import { isOvernight, todayIndex } from './branch-form';
import { slotText, timezoneShort } from './branch-labels';
import styles from './branches.module.css';

type BranchTableProps = {
  rows: readonly BranchDetail[];
  loading: boolean;
  emptyTitle: string;
  onOpen: (branch: BranchDetail) => void;
};

function TodayHours({ branch, now }: { branch: BranchDetail; now: Date }): ReactNode {
  if (!branch.openingHours) {
    return <span className={styles.muted}>{t('branches.hoursUnset')}</span>;
  }
  const slot = branch.openingHours[todayIndex(branch.timezone, now)];
  if (!slot) {
    return <span className={styles.muted}>{t('branches.closed')}</span>;
  }
  return (
    <>
      <span className={styles.num}>{slotText(slot)}</span>{' '}
      {isOvernight(slot) ? <Badge>{t('branches.overnight')}</Badge> : null}
    </>
  );
}

type NameCellProps = { branch: BranchDetail; onOpen: BranchTableProps['onOpen'] };

function NameCell({ branch, onOpen }: NameCellProps): ReactNode {
  return (
    <div className={cx(!branch.isActive && styles.inactive)}>
      <button
        type="button"
        className={styles.name}
        onClick={() => {
          onOpen(branch);
        }}
      >
        {branch.name}
      </button>
      {branch.address ? <span className={styles.sub}>{branch.address}</span> : null}
    </div>
  );
}

function columns(onOpen: BranchTableProps['onOpen'], now: Date): TableColumn<BranchDetail>[] {
  return [
    {
      key: 'code',
      label: t('branches.col.code'),
      render: (b) => (
        <span className={cx(styles.code, !b.isActive && styles.inactive)}>{b.code}</span>
      ),
    },
    {
      key: 'name',
      label: t('branches.col.branch'),
      render: (b) => <NameCell branch={b} onOpen={onOpen} />,
    },
    {
      key: 'today',
      label: t('branches.col.today'),
      render: (b) => <TodayHours branch={b} now={now} />,
    },
    {
      key: 'timezone',
      label: t('branches.col.timezone'),
      render: (b) => timezoneShort(b.timezone),
    },
    {
      key: 'price',
      label: t('branches.col.price'),
      render: (b) => t(b.pricesIncludeTax ? 'branches.vatIncluded' : 'branches.vatExcluded'),
    },
    {
      key: 'status',
      label: t('branches.col.status'),
      render: (b) => (
        <Badge tone={b.isActive ? 'success' : 'neutral'} dot>
          {t(b.isActive ? 'branches.active' : 'branches.inactive')}
        </Badge>
      ),
    },
  ];
}

/** A50 table. The branch name opens its detail; the rest of the row is read-only. */
export function BranchTable({ rows, loading, emptyTitle, onOpen }: BranchTableProps): ReactNode {
  return (
    <Table
      label={t('branches.table')}
      columns={columns(onOpen, new Date())}
      rows={rows}
      loading={loading}
      emptyState={{ icon: 'store', title: emptyTitle }}
      sort={null}
    />
  );
}
