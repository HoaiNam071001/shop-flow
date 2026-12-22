import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './stations.module.css';
import type { Confirm, StationsScreenState } from './use-stations-screen';

function texts(confirm: Confirm): { title: string; text: string; action: string } {
  if (confirm.kind === 'stop') {
    return {
      title: tf('stations.stopTitle', { name: confirm.station.name }),
      text: t('stations.stopText'),
      action: t('stations.stop'),
    };
  }
  return {
    title: tf('printers.deleteTitle', { name: confirm.printer.name }),
    text: t('printers.deleteText'),
    action: t('printers.delete'),
  };
}

/** Asks before stopping a station or deleting a printer. */
export function ConfirmDialog({
  state,
  confirm,
}: {
  state: StationsScreenState;
  confirm: Confirm;
}): ReactNode {
  const { title, text, action } = texts(confirm);
  const close = (): void => {
    if (!state.busy) {
      state.setConfirm(undefined);
    }
  };
  return (
    <Modal
      open
      role="alertdialog"
      title={title}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <div className={styles.footer}>
          <Button size="lg" variant="secondary" disabled={state.busy} onClick={close}>
            {t('stations.cancel')}
          </Button>
          <Button
            size="lg"
            variant="danger"
            loading={state.busy}
            onClick={() => {
              state.confirmed(confirm);
            }}
          >
            {action}
          </Button>
        </div>
      }
    >
      <p>{text}</p>
    </Modal>
  );
}
