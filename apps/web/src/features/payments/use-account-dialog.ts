import { zodResolver } from '@hookform/resolvers/zod';
import { PAYMENT_SETUP_CONFLICTS, type BankAccount } from '@shopflow/contracts';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t, type MessageKey } from '@/i18n';

import { accountDefaults, accountFormSchema, accountInput, type AccountForm } from './account-form';
import { conflictReason, writeErrorKey } from './payment-errors';
import type { PaymentWrite } from './payments-api';
import { usePaymentWrite } from './use-payment-setup';
import type { PaymentsScreenState } from './use-payments-screen';

export type AccountDialogProps = { state: PaymentsScreenState; account?: BankAccount };

export type AccountDialogState = {
  form: UseFormReturn<AccountForm>;
  busy: boolean;
  message?: MessageKey;
  submit: (values: AccountForm) => void;
  close: () => void;
};

export function useAccountDialog({ state, account }: AccountDialogProps): AccountDialogState {
  const form = useForm<AccountForm>({
    resolver: zodResolver(accountFormSchema),
    mode: 'onBlur',
    defaultValues: accountDefaults(account),
  });
  const write = usePaymentWrite(state.caller);
  const [message, setMessage] = useState<MessageKey>();
  function close(): void {
    if (!write.isPending) {
      state.setAccountDialog(undefined);
    }
  }
  function submit(values: AccountForm): void {
    if (!state.manage || write.isPending) {
      return;
    }
    setMessage(undefined);
    const input = accountInput(values);
    const request: PaymentWrite = account
      ? { kind: 'updateAccount', id: account.id, input }
      : { kind: 'createAccount', input };
    write.mutate(request, {
      onSuccess: () => {
        state.say(t('payments.account.saved'));
        state.setAccountDialog(undefined);
      },
      onError: (error) => {
        if (conflictReason(error) === PAYMENT_SETUP_CONFLICTS.accountTaken) {
          form.setError('accountNumber', { message: t('payments.account.taken') });
        } else {
          setMessage(writeErrorKey(error));
        }
      },
    });
  }
  return { form, busy: write.isPending, message, submit, close };
}
