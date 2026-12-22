import type { PaymentSetup } from '@shopflow/contracts';
import { Tabs } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { AccountsPane } from './AccountsPane';
import { MethodsPane } from './MethodsPane';
import type { PaymentsScreenState } from './use-payments-screen';

type Props = { state: PaymentsScreenState; setup: PaymentSetup };

export function PaymentsTabs({ state, setup }: Props): ReactNode {
  return (
    <Tabs
      label={t('payments.tabs')}
      value={state.tab}
      onChange={(tab) => {
        state.setTab(tab === 'accounts' ? 'accounts' : 'methods');
      }}
      items={[
        {
          id: 'methods',
          label: t('payments.tab.methods'),
          content: <MethodsPane state={state} setup={setup} />,
        },
        {
          id: 'accounts',
          label: t('payments.tab.accounts'),
          count: setup.accounts.length,
          content: <AccountsPane state={state} setup={setup} />,
        },
      ]}
    />
  );
}
