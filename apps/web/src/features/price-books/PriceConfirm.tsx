import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Props = {
  title: string;
  description: string;
  action: string;
  close: () => void;
  confirm: () => void;
  pending?: boolean;
};
export function PriceConfirm({
  title,
  description,
  action,
  close,
  confirm,
  pending,
}: Props): ReactNode {
  return (
    <Modal
      open
      role="alertdialog"
      title={title}
      description={description}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <>
          <Button size="sm" variant="secondary" disabled={pending} onClick={close}>
            {t('prices.cancel')}
          </Button>
          <Button size="sm" variant="danger" disabled={pending} onClick={confirm}>
            {action}
          </Button>
        </>
      }
    />
  );
}
