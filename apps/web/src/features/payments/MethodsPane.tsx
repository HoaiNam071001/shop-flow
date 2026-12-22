import type { PaymentSetup } from '@shopflow/contracts';
import { Alert, Card, Dropdown } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { MethodTable } from './MethodTable';
import { RoundingSection } from './RoundingSection';
import styles from './payments.module.css';
import type { PaymentsScreenState } from './use-payments-screen';

type Props = { state: PaymentsScreenState; setup: PaymentSetup };

/** VietQR on without an account is allowed, but the till hides it: say so. */
function hidesQr(setup: PaymentSetup, branchId: string): boolean {
  const methods = setup.branches.find((branch) => branch.branchId === branchId)?.methods ?? [];
  const qr = methods.find(({ kind }) => kind === 'vietqr');
  return qr?.enabled === true && !setup.accounts.some(({ id }) => id === qr.bankAccountId);
}

export function MethodsPane({ state, setup }: Props): ReactNode {
  const methods =
    setup.branches.find((branch) => branch.branchId === state.branchId)?.methods ?? [];
  return (
    <div className={styles.pane}>
      <Card>
        <div className={styles.branchRow}>
          <Dropdown
            label={t('payments.branch')}
            options={state.branches.map(({ id, name }) => ({ value: id, label: name }))}
            value={state.branchId}
            hint={t('payments.branchHint')}
            manage={{ href: ROUTES.branches, label: t('payments.manageBranches') }}
            onChange={state.setBranchId}
          />
        </div>
      </Card>
      {hidesQr(setup, state.branchId) ? (
        <Alert tone="warning">{t('payments.qrWarning')}</Alert>
      ) : null}
      <MethodTable state={state} setup={setup} methods={methods} />
      <RoundingSection state={state} rounding={setup.rounding} />
    </div>
  );
}
