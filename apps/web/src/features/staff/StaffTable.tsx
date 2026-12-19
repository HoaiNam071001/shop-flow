import { type Staff, type StaffGrant } from '@shopflow/contracts';
import { Avatar, Badge, Table, type TableColumn } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import styles from './staff.module.css';

type StaffTableProps = {
  rows: readonly Staff[];
  loading: boolean;
  emptyTitle: string;
  /** The signed-in user, marked "Bạn". */
  userId: string;
  onOpen: (staff: Staff) => void;
};

const chipText = (grant: StaffGrant): string =>
  tf('staff.grantChip', { role: grant.roleName, scope: grant.branchName ?? t('staff.chain') });

function Grants({ staff }: { staff: Staff }): ReactNode {
  if (staff.grants.length === 0) {
    return <Badge tone="warning">{t('staff.noRole')}</Badge>;
  }
  return (
    <div className={styles.chips}>
      {staff.grants.map((grant) => (
        <Badge key={`${grant.roleId}|${grant.branchId ?? ''}`}>{chipText(grant)}</Badge>
      ))}
    </div>
  );
}

function WhoCell({
  staff,
  you,
  onOpen,
}: {
  staff: Staff;
  you: boolean;
  onOpen: StaffTableProps['onOpen'];
}): ReactNode {
  return (
    <div className={cx(styles.who, staff.status === 'locked' && styles.inactive)}>
      <Avatar name={staff.name} />
      <div className={styles.text}>
        <span className={styles.nameLine}>
          <button
            type="button"
            className={styles.name}
            onClick={() => {
              onOpen(staff);
            }}
          >
            {staff.name}
          </button>
          {you ? <Badge tone="info">{t('staff.you')}</Badge> : null}
        </span>
        <span className={styles.sub}>{staff.email}</span>
      </div>
    </div>
  );
}

function columns(userId: string, onOpen: StaffTableProps['onOpen']): TableColumn<Staff>[] {
  return [
    {
      key: 'staff',
      label: t('staff.col.staff'),
      render: (s) => <WhoCell staff={s} you={s.id === userId} onOpen={onOpen} />,
    },
    { key: 'grants', label: t('staff.col.grants'), render: (s) => <Grants staff={s} /> },
    {
      key: 'status',
      label: t('staff.col.status'),
      render: (s) => (
        <Badge tone={s.status === 'active' ? 'success' : 'neutral'} dot>
          {t(s.status === 'active' ? 'staff.active' : 'staff.locked')}
        </Badge>
      ),
    },
  ];
}

/** A40 table. The name opens the account; the rest of the row is read-only. */
export function StaffTable({
  rows,
  loading,
  emptyTitle,
  userId,
  onOpen,
}: StaffTableProps): ReactNode {
  return (
    <Table
      label={t('staff.table')}
      columns={columns(userId, onOpen)}
      rows={rows}
      loading={loading}
      emptyState={{ icon: 'users', title: emptyTitle }}
      sort={null}
    />
  );
}
