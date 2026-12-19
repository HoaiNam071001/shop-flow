import { Alert, Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { useBranches } from '@/lib/branches';
import { useRoles } from '@/lib/roles';

import { StaffDialogs } from './StaffDialogs';
import { StaffFilters } from './StaffFilters';
import { StaffTable } from './StaffTable';
import { useStaffList, type Caller } from './staff-api';
import styles from './staff.module.css';
import { useStaffScreen, type StaffScreenState } from './use-staff-screen';

export type StaffScreenProps = Caller & {
  /** Places the toolbar actions and the page content inside the admin frame. */
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

function LoadError({ onRetry }: { onRetry: () => void }): ReactNode {
  return (
    <Alert
      tone="danger"
      action={
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {t('error.retry')}
        </Button>
      }
    >
      {t('staff.loadError')}
    </Alert>
  );
}

type BodyProps = { caller: Caller; state: StaffScreenState };

function Body({ caller, state }: BodyProps): ReactNode {
  const list = useStaffList(caller, state);
  const roles = useRoles(caller);
  const branches = useBranches(caller);
  const filtered = state.q !== '' || state.branchId !== '';
  return (
    <div className={styles.page}>
      <StaffFilters
        status={state.status}
        onStatus={state.setStatus}
        branches={branches.data ?? []}
        branchId={state.branchId}
        onBranch={state.setBranchId}
        onSearch={state.setQ}
        count={list.isSuccess ? tf('staff.count', { count: list.data.length }) : undefined}
      />
      {list.isError ? (
        <LoadError onRetry={() => void list.refetch()} />
      ) : (
        <StaffTable
          rows={list.data ?? []}
          loading={list.isPending}
          emptyTitle={t(filtered ? 'staff.emptyFilter' : 'staff.emptyStatus')}
          userId={caller.userId}
          onOpen={(staff) => {
            state.setDialog({ kind: 'edit', staff });
          }}
        />
      )}
      <StaffDialogs
        token={caller.token}
        userId={caller.userId}
        roles={roles.data ?? []}
        branches={branches.data ?? []}
        state={state}
      />
      <ToastRegion label={t('staff.notices')}>
        {state.notice ? (
          <Toast
            key={state.notice.id}
            tone="success"
            title={state.notice.text}
            closeLabel={t('close')}
          />
        ) : null}
      </ToastRegion>
    </div>
  );
}

/** A40 Nhân viên: list with filters, account modal, lock and password reset. */
export function StaffScreen({ frame, ...caller }: StaffScreenProps): ReactNode {
  const state = useStaffScreen();
  const actions = (
    <Button
      size="sm"
      icon={<Icon name="plus" />}
      onClick={() => {
        state.setDialog({ kind: 'edit' });
      }}
    >
      {t('staff.add')}
    </Button>
  );
  return frame(actions, <Body caller={caller} state={state} />);
}
