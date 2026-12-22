import type { BankAccount, PaymentSetup } from '@shopflow/contracts';
import { Button, EmptyState, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { bankName, branchesUsing, maskedNumber } from './payment-text';
import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

type Props = { state: PaymentsScreenState; setup: PaymentSetup };

function Actions({
  account,
  state,
}: {
  account: BankAccount;
  state: PaymentsScreenState;
}): ReactNode {
  const disabled = !state.manage || state.busy;
  return (
    <span className={styles.actions}>
      <Button
        size="lg"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          state.setAccountDialog({ account });
        }}
      >
        {t('payments.accounts.edit')}
      </Button>
      <Button
        size="lg"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          state.removeAccount(account);
        }}
      >
        {t('payments.accounts.delete')}
      </Button>
    </span>
  );
}

function columns({ state, setup }: Props): TableColumn<BankAccount>[] {
  return [
    { key: 'bank', label: t('payments.col.bank'), render: ({ bankCode }) => bankName(bankCode) },
    {
      key: 'number',
      label: t('payments.col.number'),
      render: ({ accountNumber }) => maskedNumber(accountNumber),
    },
    { key: 'owner', label: t('payments.col.owner'), render: ({ accountName }) => accountName },
    {
      key: 'usedAt',
      label: t('payments.col.usedAt'),
      render: ({ id }) => {
        const names = branchesUsing(setup, id, state.names);
        return names.length > 0 ? (
          names.join(', ')
        ) : (
          <span className={styles.hint}>{t('payments.accounts.unused')}</span>
        );
      },
    },
    {
      key: 'actions',
      label: t('payments.col.actions'),
      render: (account) => <Actions account={account} state={state} />,
    },
  ];
}

export function AccountsPane(props: Props): ReactNode {
  const { accounts } = props.setup;
  return (
    <div className={styles.pane}>
      <p className={styles.note}>{t('payments.accounts.note')}</p>
      {accounts.length > 0 ? (
        <Table
          columns={columns(props)}
          rows={accounts}
          label={t('payments.accounts.list')}
          emptyState={{ title: t('payments.accounts.empty') }}
        />
      ) : (
        <EmptyState icon="price" title={t('payments.accounts.empty')} />
      )}
    </div>
  );
}
