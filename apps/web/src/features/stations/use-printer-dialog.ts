import { zodResolver } from '@hookform/resolvers/zod';
import { KITCHEN_SETUP_CONFLICTS, type KitchenSetup, type Printer } from '@shopflow/contracts';
import { useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';

import { t, tf, type MessageKey } from '@/i18n';

import {
  printerDefaults,
  printerFormSchema,
  printerInput,
  type PrinterFormOutput,
  type PrinterFormValues,
} from './printer-form';
import { conflictReason, writeErrorKey } from './setup-errors';
import type { SetupWrite } from './stations-api';
import { useSetupWrite } from './use-setup';
import type { StationsScreenState } from './use-stations-screen';

export type PrinterDialogProps = {
  state: StationsScreenState;
  setup: KitchenSetup;
  printer?: Printer;
  manage: boolean;
};

export type PrinterDialogState = {
  form: UseFormReturn<PrinterFormValues, unknown, PrinterFormOutput>;
  busy: boolean;
  message?: MessageKey;
  submit: (values: PrinterFormOutput) => void;
  close: () => void;
};

export function usePrinterDialog({
  state,
  printer,
  manage,
}: PrinterDialogProps): PrinterDialogState {
  const form = useForm<PrinterFormValues, unknown, PrinterFormOutput>({
    resolver: zodResolver(printerFormSchema),
    mode: 'onBlur',
    defaultValues: printerDefaults(printer),
  });
  const write = useSetupWrite(state.caller);
  const [message, setMessage] = useState<MessageKey>();
  function close(): void {
    if (!write.isPending) {
      state.setPrinterDialog(undefined);
    }
  }
  function submit(values: PrinterFormOutput): void {
    if (!manage || write.isPending) {
      return;
    }
    setMessage(undefined);
    const input = printerInput(values);
    const request: SetupWrite = printer
      ? { kind: 'updatePrinter', id: printer.id, input }
      : { kind: 'createPrinter', input };
    write.mutate(request, {
      onSuccess: () => {
        state.say(tf('printers.saved', { name: input.name }));
        state.setPrinterDialog(undefined);
      },
      onError: (error) => {
        if (conflictReason(error) === KITCHEN_SETUP_CONFLICTS.nameTaken) {
          form.setError('name', { message: t('printers.nameTaken') });
        } else {
          setMessage(writeErrorKey(error));
        }
      },
    });
  }
  return { form, busy: write.isPending, message, submit, close };
}
