import { Alert, Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import { AccountDialog } from './AccountDialog';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { MethodDialog } from './MethodDialog';
import { PaymentsTabs } from './PaymentsTabs';
import { SetupStatus } from './SetupStatus';
import styles from './payments.module.css';
import {
  usePaymentsScreen,
  type PaymentsScreenInput,
  type PaymentsScreenState,
} from './use-payments-screen';

export type PaymentsScreenProps = PaymentsScreenInput & {
  /** Why the user only reads, or undefined when they may edit. */
  readOnly?: MessageKey;
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

function addButton(state: PaymentsScreenState): ReactNode {
  if (!state.manage || state.tab !== 'accounts' || !state.setup.isSuccess) {
    return null;
  }
  return (
    <Button
      variant="primary"
      size="lg"
      icon={<Icon name="plus" />}
      disabled={state.busy}
      onClick={() => {
        state.setAccountDialog({});
      }}
    >
      {t('payments.addAccount')}
    </Button>
  );
}

function dialogs(state: PaymentsScreenState): ReactNode {
  const setup = state.setup.data;
  if (!setup) {
    return null;
  }
  const method = setup.branches
    .find((branch) => branch.branchId === state.branchId)
    ?.methods.find(({ kind }) => kind === state.methodDialog);
  return (
    <>
      {method ? <MethodDialog state={state} setup={setup} method={method} /> : null}
      {state.accountDialog ? (
        <AccountDialog state={state} account={state.accountDialog.account} />
      ) : null}
      {state.confirm ? <DeleteAccountDialog state={state} account={state.confirm} /> : null}
    </>
  );
}

/** A53: payment methods per branch, receiving accounts and rounding. */
export function PaymentsScreen({ readOnly, frame, ...input }: PaymentsScreenProps): ReactNode {
  const state = usePaymentsScreen(input);
  const setup = state.setup.data;
  return frame(
    addButton(state),
    <div className={styles.page}>
      {readOnly ? <Alert tone="warning">{t(readOnly)}</Alert> : null}
      {setup ? <PaymentsTabs state={state} setup={setup} /> : <SetupStatus query={state.setup} />}
      {dialogs(state)}
      <ToastRegion label={t('payments.notices')}>
        {state.notice ? (
          <Toast
            key={state.notice.id}
            title={state.notice.text}
            tone={state.notice.tone}
            closeLabel={t('close')}
          />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
