import {
  ALWAYS_ON_METHODS,
  BANK_METHODS,
  CONFIGURABLE_METHODS,
  isMethodIn,
  UNAVAILABLE_METHODS,
  type PaymentMethod,
  type PaymentSetup,
} from '@shopflow/contracts';
import { Badge, Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { accountLabel } from './payment-text';
import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

type Props = { method: PaymentMethod; setup: PaymentSetup; state: PaymentsScreenState };

/** What a method is set to, in words: account, confirmation rules. */
function summary(method: PaymentMethod, setup: PaymentSetup): { key: string; node: ReactNode }[] {
  const parts: { key: string; node: ReactNode }[] = [];
  if (isMethodIn(BANK_METHODS, method.kind)) {
    const account = setup.accounts.find(({ id }) => id === method.bankAccountId);
    parts.push({
      key: 'account',
      node: account ? (
        accountLabel(account)
      ) : (
        <Badge tone="warning">{t('payments.noAccountChosen')}</Badge>
      ),
    });
  }
  const manual = method.allowManualConfirm ? 'payments.manual' : 'payments.noManual';
  parts.push({ key: 'manual', node: t(manual) });
  if (method.requireReference) {
    parts.push({ key: 'reference', node: t('payments.refRequired') });
  }
  return parts;
}

export function MethodConfig({ method, setup, state }: Props): ReactNode {
  if (isMethodIn(UNAVAILABLE_METHODS, method.kind)) {
    return <span className={styles.hint}>{t('payments.unsupported')}</span>;
  }
  if (isMethodIn(ALWAYS_ON_METHODS, method.kind)) {
    return <span className={styles.hint}>{t('payments.noConfig')}</span>;
  }
  return (
    <span className={styles.config}>
      {summary(method, setup).map(({ key, node }, index) => (
        <span key={key}>
          {index > 0 ? ' · ' : null}
          {node}
        </span>
      ))}
      {isMethodIn(CONFIGURABLE_METHODS, method.kind) ? (
        <Button
          size="lg"
          variant="secondary"
          disabled={!state.manage || state.busy}
          onClick={() => {
            state.setMethodDialog(method.kind);
          }}
        >
          {t('payments.configure')}
        </Button>
      ) : null}
    </span>
  );
}
