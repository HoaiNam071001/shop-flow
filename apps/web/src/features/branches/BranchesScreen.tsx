import { Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { BranchDialog } from './BranchDialog';
import { BranchList } from './BranchList';
import { StopBranchDialog } from './StopBranchDialog';
import { useBranchAdminList, type Caller } from './branches-api';
import styles from './branches.module.css';
import { useBranchesScreen, type BranchesScreenState } from './use-branches-screen';

export type BranchesScreenProps = Caller & {
  /** Organization-wide `branch.manage`: may add, stop and restart branches. */
  canLifecycle: boolean;
  /** Places the toolbar actions and the page content inside the admin frame. */
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

type DialogsProps = { token: string; canLifecycle: boolean; state: BranchesScreenState };

function Dialogs({ token, canLifecycle, state }: DialogsProps): ReactNode {
  return (
    <>
      {state.editing ? (
        <BranchDialog
          token={token}
          branch={state.editing.branch}
          canLifecycle={canLifecycle}
          onClose={() => {
            state.setEditing(undefined);
          }}
          onSaved={state.notify}
          onStop={state.setStopping}
        />
      ) : null}
      {state.stopping ? (
        <StopBranchDialog
          token={token}
          branch={state.stopping}
          onClose={() => {
            state.setStopping(undefined);
          }}
          onStopped={state.notify}
        />
      ) : null}
    </>
  );
}

/** A50 Chi nhánh: list with search and status filter, detail modal, stop and restart. */
export function BranchesScreen({ frame, canLifecycle, ...caller }: BranchesScreenProps): ReactNode {
  const state = useBranchesScreen();
  const list = useBranchAdminList(caller, { status: state.status, q: state.q });
  const actions = canLifecycle ? (
    <Button
      size="sm"
      icon={<Icon name="plus" />}
      disabled={!list.isSuccess}
      onClick={() => {
        state.setEditing({});
      }}
    >
      {t('branches.add')}
    </Button>
  ) : null;
  return frame(
    actions,
    <div className={styles.page}>
      <BranchList list={list} state={state} />
      <Dialogs token={caller.token} canLifecycle={canLifecycle} state={state} />
      <ToastRegion label={t('branches.notices')}>
        {state.notice ? (
          <Toast
            key={state.notice.id}
            tone="success"
            title={state.notice.text}
            closeLabel={t('close')}
          />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
