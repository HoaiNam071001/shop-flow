import { type PaymentSetup } from '@shopflow/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { t } from '@/i18n';
import type { Say } from '@/lib/use-notice';

import { writeErrorKey } from './payment-errors';
import {
  getSetup,
  sendWrite,
  setupKey,
  type PaymentsCaller,
  type PaymentWrite,
} from './payments-api';

export function usePaymentSetup(caller: PaymentsCaller): ReturnType<typeof useQuery<PaymentSetup>> {
  return useQuery({
    queryKey: setupKey(caller),
    queryFn: ({ signal }) => getSetup(caller, signal),
    retry: false,
  });
}

/**
 * Sends one write and puts the setup it answers in the cache. A refused write reloads the setup,
 * so the screen never keeps a view the server has moved past.
 */
export function usePaymentWrite(
  caller: PaymentsCaller,
): ReturnType<typeof useMutation<PaymentSetup, Error, PaymentWrite>> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (write: PaymentWrite) => sendWrite(caller, write),
    onSuccess: (setup) => {
      client.setQueryData(setupKey(caller), setup);
    },
    onError: () => client.invalidateQueries({ queryKey: setupKey(caller) }),
  });
}

/** Fire-and-report writes of the lists: a toast either way, one write at a time. */
export function usePaymentRunner(
  caller: PaymentsCaller,
  report: { say: Say; settled: () => void },
): { run: (write: PaymentWrite, success: string) => void; busy: boolean } {
  const mutation = usePaymentWrite(caller);
  function run(write: PaymentWrite, success: string): void {
    if (mutation.isPending) {
      return;
    }
    mutation.mutate(write, {
      onSuccess: () => {
        report.say(success);
      },
      onError: (error) => {
        report.say(t(writeErrorKey(error)), 'danger');
      },
      onSettled: report.settled,
    });
  }
  return { run, busy: mutation.isPending };
}
