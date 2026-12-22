import type { BankAccount } from '@shopflow/contracts';
import { Button, Modal } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { accountLabel } from './payment-text';
import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

type Props = { state: PaymentsScreenState; account: BankAccount };

/** Asks before an unused receiving account is deleted. */
export function DeleteAccountDialog({ state, account }: Props): ReactNode {
  const close = (): void => {
    if (!state.busy) {
      state.setConfirm(undefined);
    }
  };
  return (
    <Modal
      open
      role="alertdialog"
      title={tf('payments.accounts.deleteTitle', { account: accountLabel(account) })}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <div className={styles.footer}>
          <Button size="lg" variant="secondary" disabled={state.busy} onClick={close}>
            {t('payments.cancel')}
          </Button>
          <Button
            size="lg"
            variant="danger"
            loading={state.busy}
            onClick={() => {
              state.confirmed(account);
            }}
          >
            {t('payments.accounts.deleteAction')}
          </Button>
        </div>
      }
    >
      <p>{t('payments.accounts.deleteText')}</p>
    </Modal>
  );
}
