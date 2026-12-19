import { type Staff } from '@shopflow/contracts';
import { Alert, Button, Modal } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t, tf, type MessageKey } from '@/i18n';

import { staffConflictOf, useStaffWrite } from './staff-api';
import styles from './staff.module.css';

type LockDialogProps = {
  token: string;
  staff: Staff;
  onClose: () => void;
  onLocked: (message: string) => void;
};

const REFUSAL: Record<string, MessageKey> = {
  last_owner: 'staff.lastOwner',
  self_lock: 'staff.selfLock',
};

function useLock({ token, staff, onLocked }: LockDialogProps) {
  const write = useStaffWrite(token);
  const [problem, setProblem] = useState<string>();
  const lock = (): void => {
    setProblem(undefined);
    write.mutate(
      { kind: 'lock', id: staff.id },
      {
        onSuccess: () => {
          onLocked(tf('staff.lockedDone', { name: staff.name }));
        },
        onError: (error) => {
          const reason = staffConflictOf(error)?.reason ?? '';
          setProblem(t(REFUSAL[reason] ?? 'staff.saveError'));
        },
      },
    );
  };
  return { lock, problem, pending: write.isPending };
}

/** Confirms locking an account, or says why it cannot be locked. */
export function LockDialog(props: LockDialogProps): ReactNode {
  const { staff, onClose } = props;
  const { lock, problem, pending } = useLock(props);
  return (
    <Modal
      open
      title={tf('staff.lockTitle', { name: staff.name })}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t('staff.cancel')}
          </Button>
          <Button size="sm" variant="danger" loading={pending} disabled={pending} onClick={lock}>
            {t('staff.lock')}
          </Button>
        </>
      }
    >
      {problem ? <Alert tone="danger">{problem}</Alert> : null}
      <ul className={styles.list}>
        <li>{t('staff.lock.signOut')}</li>
        <li>{t('staff.lock.history')}</li>
        <li>{t('staff.lock.undo')}</li>
      </ul>
    </Modal>
  );
}
