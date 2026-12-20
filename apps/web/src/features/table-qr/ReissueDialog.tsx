import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

type Props = { code: string; busy: boolean; onConfirm: () => void; onClose: () => void };

/** Replacing a QR kills the one already printed, so it asks first. */
export function ReissueDialog({ code, busy, onConfirm, onClose }: Props): ReactNode {
  return (
    <Modal
      open
      title={tf('qr.reissueTitle', { code })}
      closeLabel={t('close')}
      onClose={onClose}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onClose}>
            {t('qr.cancel')}
          </Button>
          <Button size="sm" variant="danger" disabled={busy} onClick={onConfirm}>
            {t('qr.reissue')}
          </Button>
        </>
      }
    >
      <p>{t('qr.reissueBody')}</p>
    </Modal>
  );
}
