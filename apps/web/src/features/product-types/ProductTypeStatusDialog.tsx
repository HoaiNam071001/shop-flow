import { Button, Modal, Alert } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import type { DialogState } from './use-product-type-dialog';

export function ProductTypeStatusDialog({ dialog }: { dialog: DialogState }): ReactNode {
  const { current, pending } = dialog;
  if (!current || !dialog.confirming) {
    return null;
  }
  const cancel = (): void => {
    if (!pending) {
      dialog.setConfirming(false);
    }
  };
  return (
    <Modal
      open
      title={tf(current.isActive ? 'productTypes.confirmStop' : 'productTypes.confirmResume', {
        name: current.name,
      })}
      description={t('productTypes.confirmHint')}
      closeLabel={t('close')}
      onClose={cancel}
      footer={
        <>
          <Button variant="secondary" disabled={pending} onClick={cancel}>
            {t('productTypes.cancel')}
          </Button>
          <Button
            loading={pending}
            variant={current.isActive ? 'danger' : 'primary'}
            onClick={dialog.changeStatus}
          >
            {t(current.isActive ? 'productTypes.off' : 'productTypes.resume')}
          </Button>
        </>
      }
    >
      {dialog.error ? <Alert tone="danger">{dialog.error}</Alert> : null}
    </Modal>
  );
}
