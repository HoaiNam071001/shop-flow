import { type Role } from '@shopflow/contracts';
import { Alert, Button, Modal } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { roleConflictOf, useRoleWrite } from './roles-api';

type DeleteRoleDialogProps = {
  token: string;
  role: Role;
  onClose: () => void;
  onDeleted: (message: string) => void;
};

function useDeleteRole({ token, role, onDeleted }: DeleteRoleDialogProps) {
  const write = useRoleWrite(token);
  const [userCount, setUserCount] = useState(role.userCount);
  const [failed, setFailed] = useState(false);
  const remove = (): void => {
    setFailed(false);
    write.mutate(
      { kind: 'remove', id: role.id },
      {
        onSuccess: () => {
          onDeleted(t('roles.deleted'));
        },
        onError: (error) => {
          const conflict = roleConflictOf(error);
          if (conflict?.reason === 'in_use') {
            setUserCount(conflict.userCount);
          } else {
            setFailed(true);
          }
        },
      },
    );
  };
  return { remove, userCount, failed, pending: write.isPending };
}

type FooterProps = { busy: boolean; pending: boolean; onClose: () => void; onRemove: () => void };

function Footer({ busy, pending, onClose, onRemove }: FooterProps): ReactNode {
  if (busy) {
    return (
      <Button size="sm" onClick={onClose}>
        {t('roles.understood')}
      </Button>
    );
  }
  return (
    <>
      <Button size="sm" variant="secondary" onClick={onClose}>
        {t('roles.cancel')}
      </Button>
      <Button size="sm" variant="danger" loading={pending} disabled={pending} onClick={onRemove}>
        {t('roles.delete')}
      </Button>
    </>
  );
}

/** Confirms deleting an unused role. A role still given to staff says so and stays. */
export function DeleteRoleDialog(props: DeleteRoleDialogProps): ReactNode {
  const { role, onClose } = props;
  const { remove, userCount, failed, pending } = useDeleteRole(props);
  const busy = userCount > 0;
  return (
    <Modal
      open
      title={busy ? t('roles.busyTitle') : tf('roles.deleteTitle', { name: role.name })}
      closeLabel={t('close')}
      onClose={onClose}
      footer={<Footer busy={busy} pending={pending} onClose={onClose} onRemove={remove} />}
    >
      {failed ? <Alert tone="danger">{t('roles.saveError')}</Alert> : null}
      <p>
        {busy ? tf('roles.busyBody', { name: role.name, count: userCount }) : t('roles.deleteBody')}
      </p>
    </Modal>
  );
}
