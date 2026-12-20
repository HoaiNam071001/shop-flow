import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

type Props = { stay: () => void; discard: () => void };

export function FloorLeaveDialog({ stay, discard }: Props): ReactNode {
  return (
    <Modal
      open
      role="alertdialog"
      title={t('floor.leave')}
      description={t('floor.leaveText')}
      closeLabel={t('close')}
      onClose={stay}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={stay}>
            {t('floor.stay')}
          </Button>
          <Button size="sm" variant="danger" onClick={discard}>
            {t('floor.discard')}
          </Button>
        </>
      }
    />
  );
}
