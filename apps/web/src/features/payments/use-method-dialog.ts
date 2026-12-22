import { zodResolver } from '@hookform/resolvers/zod';
import {
  BANK_METHODS,
  isMethodIn,
  type PaymentMethod,
  type PaymentSetup,
} from '@shopflow/contracts';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { tf, type MessageKey } from '@/i18n';

import { methodDefaults, methodFormSchema, methodInput, type MethodForm } from './method-form';
import { writeErrorKey } from './payment-errors';
import { methodName } from './payment-text';
import { usePaymentWrite } from './use-payment-setup';
import type { PaymentsScreenState } from './use-payments-screen';

export type MethodDialogProps = {
  state: PaymentsScreenState;
  setup: PaymentSetup;
  method: PaymentMethod;
};

export type MethodDialogState = {
  form: UseFormReturn<MethodForm>;
  bank: boolean;
  /** A bank method with no account to take payments into. */
  noAccount: boolean;
  busy: boolean;
  message?: MessageKey;
  submit: (values: MethodForm) => void;
  close: () => void;
};

export function useMethodDialog({ state, setup, method }: MethodDialogProps): MethodDialogState {
  const bank = isMethodIn(BANK_METHODS, method.kind);
  const form = useForm<MethodForm>({
    resolver: zodResolver(methodFormSchema),
    mode: 'onBlur',
    defaultValues: methodDefaults(method, setup.accounts),
  });
  const write = usePaymentWrite(state.caller);
  const [message, setMessage] = useState<MessageKey>();
  const noAccount = bank && setup.accounts.length === 0;
  function close(): void {
    if (!write.isPending) {
      state.setMethodDialog(undefined);
    }
  }
  function submit(values: MethodForm): void {
    if (!state.manage || noAccount || write.isPending) {
      return;
    }
    setMessage(undefined);
    const request = {
      kind: 'configure',
      branchId: state.branchId,
      method: method.kind,
      input: methodInput(values, bank),
    } as const;
    write.mutate(request, {
      onSuccess: () => {
        state.say(tf('payments.method.saved', { name: methodName(method.kind) }));
        state.setMethodDialog(undefined);
      },
      onError: (error) => {
        setMessage(writeErrorKey(error));
      },
    });
  }
  return { form, bank, noAccount, busy: write.isPending, message, submit, close };
}
