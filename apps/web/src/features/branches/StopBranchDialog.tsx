import { type BranchConflict, type BranchDetail } from '@shopflow/contracts';
import { Alert, Button, Modal } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { branchConflictOf, useBranchWrite } from './branches-api';
import styles from './branches.module.css';

type StopBranchDialogProps = {
  token: string;
  branch: BranchDetail;
  onClose: () => void;
  onStopped: (message: string) => void;
};

type BlockedProps = { branch: BranchDetail; conflict: BranchConflict; onClose: () => void };

/** What still keeps the branch running: open orders, or it is the last active branch. */
function BlockedDialog({ branch, conflict, onClose }: BlockedProps): ReactNode {
  return (
    <Modal
      open
      title={t('branches.busyTitle')}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <Button size="sm" onClick={onClose}>
          {t('branches.understood')}
        </Button>
      }
    >
      {conflict.reason === 'open_orders' ? (
        <>
          <p>{tf('branches.busyBody', { name: branch.name })}</p>
          <ul className={styles.list}>
            <li>{tf('branches.openOrders', { count: conflict.openOrders })}</li>
          </ul>
        </>
      ) : (
        <p>{t('branches.lastActive')}</p>
      )}
    </Modal>
  );
}

function useStop({ token, branch, onStopped }: StopBranchDialogProps) {
  const write = useBranchWrite(token);
  const [blocked, setBlocked] = useState<BranchConflict>();
  const [failed, setFailed] = useState(false);
  const stop = (): void => {
    setFailed(false);
    write.mutate(
      { kind: 'deactivate', id: branch.id },
      {
        onSuccess: () => {
          onStopped(tf('branches.deactivated', { name: branch.name }));
        },
        onError: (error) => {
          const conflict = branchConflictOf(error);
          setBlocked(conflict);
          setFailed(conflict === undefined);
        },
      },
    );
  };
  return { stop, blocked, failed, pending: write.isPending };
}

/** Confirms stopping a branch, or says what blocks it. */
export function StopBranchDialog(props: StopBranchDialogProps): ReactNode {
  const { branch, onClose } = props;
  const { stop, blocked, failed, pending } = useStop(props);
  if (blocked) {
    return <BlockedDialog branch={branch} conflict={blocked} onClose={onClose} />;
  }
  return (
    <Modal
      open
      title={tf('branches.confirmTitle', { name: branch.name })}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t('branches.cancel')}
          </Button>
          <Button size="sm" variant="danger" loading={pending} disabled={pending} onClick={stop}>
            {t('branches.deactivate')}
          </Button>
        </>
      }
    >
      {failed ? <Alert tone="danger">{t('branches.saveError')}</Alert> : null}
      <ul className={styles.list}>
        <li>{t('branches.confirm.staff')}</li>
        <li>{t('branches.confirm.qr')}</li>
        <li>{t('branches.confirm.data')}</li>
      </ul>
    </Modal>
  );
}
