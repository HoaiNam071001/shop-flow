import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Props = { onStay: () => void; onLeave: () => void };

export function ProductLeaveDialog({ onStay, onLeave }: Props): ReactNode {
  return (
    <Modal
      open
      title={t('products.leave')}
      description={t('products.leaveText')}
      closeLabel={t('close')}
      onClose={onStay}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onStay}>
            {t('products.stay')}
          </Button>
          <Button size="sm" variant="danger" onClick={onLeave}>
            {t('products.discard')}
          </Button>
        </>
      }
    />
  );
}
