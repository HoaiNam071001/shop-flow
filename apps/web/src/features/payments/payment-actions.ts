import {
  BANK_METHODS,
  isMethodIn,
  type BankAccount,
  type PaymentMethod,
  type PaymentRounding,
  type PaymentSetup,
} from '@shopflow/contracts';

import { t, tf } from '@/i18n';
import type { Say } from '@/lib/use-notice';

import { branchesUsing, methodName } from './payment-text';
import type { PaymentWrite } from './payments-api';

type Context = {
  setup?: PaymentSetup;
  branch: { id: string; name: string };
  names: ReadonlyMap<string, string>;
  run: (write: PaymentWrite, success: string) => void;
  say: Say;
  ask: (account: BankAccount) => void;
};

export type PaymentActions = {
  toggle: (method: PaymentMethod, enabled: boolean) => void;
  move: (index: number, offset: -1 | 1) => void;
  setRounding: (rounding: PaymentRounding) => void;
  removeAccount: (account: BankAccount) => void;
  confirmed: (account: BankAccount) => void;
};

function methodsOf(setup: PaymentSetup | undefined, branchId: string): PaymentMethod[] {
  return setup?.branches.find((item) => item.branchId === branchId)?.methods ?? [];
}

/** List actions of A53. A bank method needs an account first; deleting an account asks first. */
export function paymentActions({ setup, branch, names, run, say, ask }: Context): PaymentActions {
  return {
    toggle: (method, enabled) => {
      if (enabled && isMethodIn(BANK_METHODS, method.kind) && setup?.accounts.length === 0) {
        say(t('payments.needAccount'), 'danger');
        return;
      }
      const values = { name: methodName(method.kind), branch: branch.name };
      run(
        { kind: 'enable', branchId: branch.id, method: method.kind, enabled },
        tf(enabled ? 'payments.enabled' : 'payments.disabled', values),
      );
    },
    move: (index, offset) => {
      const kinds = methodsOf(setup, branch.id).map(({ kind }) => kind);
      const [moved] = kinds.splice(index, 1);
      if (moved !== undefined) {
        kinds.splice(index + offset, 0, moved);
        run({ kind: 'arrange', branchId: branch.id, kinds }, t('payments.arranged'));
      }
    },
    setRounding: (rounding) => {
      run({ kind: 'rounding', rounding }, t('payments.rounding.saved'));
    },
    removeAccount: (account) => {
      if (setup && branchesUsing(setup, account.id, names).length > 0) {
        say(t('payments.accounts.inUse'), 'danger');
      } else {
        ask(account);
      }
    },
    confirmed: (account) => {
      run({ kind: 'deleteAccount', id: account.id }, t('payments.accounts.deleted'));
    },
  };
}
