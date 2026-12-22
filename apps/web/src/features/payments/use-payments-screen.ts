import type { BankAccount, PaymentMethodKind } from '@shopflow/contracts';
import { useState } from 'react';

import { useNotice, type Notice, type Say } from '@/lib/use-notice';

import { paymentActions, type PaymentActions } from './payment-actions';
import type { PaymentWrite, PaymentsCaller } from './payments-api';
import { usePaymentRunner, usePaymentSetup } from './use-payment-setup';

export type PaymentsTab = 'methods' | 'accounts';
export type BranchOption = { id: string; name: string };

export type PaymentsScreenState = PaymentActions & {
  caller: PaymentsCaller;
  setup: ReturnType<typeof usePaymentSetup>;
  manage: boolean;
  busy: boolean;
  tab: PaymentsTab;
  setTab: (tab: PaymentsTab) => void;
  branches: BranchOption[];
  names: ReadonlyMap<string, string>;
  branchId: string;
  setBranchId: (id: string) => void;
  methodDialog?: PaymentMethodKind;
  setMethodDialog: (kind?: PaymentMethodKind) => void;
  accountDialog?: { account?: BankAccount };
  setAccountDialog: (dialog?: { account?: BankAccount }) => void;
  confirm?: BankAccount;
  setConfirm: (account?: BankAccount) => void;
  notice?: Notice;
  say: Say;
  run: (write: PaymentWrite, success: string) => void;
};

export type PaymentsScreenInput = {
  caller: PaymentsCaller;
  manage: boolean;
  initialTab: PaymentsTab;
  /** Branches the user knows by name; the first shown is the one the frame is in. */
  branches: BranchOption[];
  branchId: string;
};

/** The branches of the setup, named, with the frame's branch picked when it is one of them. */
function useBranchChoice(
  input: PaymentsScreenInput,
  setup: ReturnType<typeof usePaymentSetup>,
): {
  branches: BranchOption[];
  names: Map<string, string>;
  branchId: string;
  setBranchId: (id: string) => void;
} {
  const names = new Map(input.branches.map(({ id, name }) => [id, name]));
  const branches = (setup.data?.branches ?? []).map(({ branchId }) => ({
    id: branchId,
    name: names.get(branchId) ?? branchId,
  }));
  const [chosen, setBranchId] = useState(input.branchId);
  const branchId = branches.some(({ id }) => id === chosen) ? chosen : (branches[0]?.id ?? chosen);
  return { branches, names, branchId, setBranchId };
}

export function usePaymentsScreen(input: PaymentsScreenInput): PaymentsScreenState {
  const setup = usePaymentSetup(input.caller);
  const choice = useBranchChoice(input, setup);
  const [tab, setTab] = useState<PaymentsTab>(input.initialTab);
  const [methodDialog, setMethodDialog] = useState<PaymentMethodKind>();
  const [accountDialog, setAccountDialog] = useState<{ account?: BankAccount }>();
  const [confirm, setConfirm] = useState<BankAccount>();
  const { notice, say } = useNotice();
  const { run, busy } = usePaymentRunner(input.caller, {
    say,
    settled: () => {
      setConfirm(undefined);
    },
  });
  const branch = { id: choice.branchId, name: choice.names.get(choice.branchId) ?? '' };
  return {
    ...paymentActions({
      setup: setup.data,
      branch,
      names: choice.names,
      run,
      say,
      ask: setConfirm,
    }),
    ...choice,
    caller: input.caller,
    setup,
    manage: input.manage,
    busy,
    tab,
    setTab,
    methodDialog,
    setMethodDialog,
    accountDialog,
    setAccountDialog,
    confirm,
    setConfirm,
    notice,
    say,
    run,
  };
}
