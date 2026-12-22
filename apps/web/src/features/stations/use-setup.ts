import { type KitchenSetup } from '@shopflow/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { t } from '@/i18n';

import { writeErrorKey } from './setup-errors';
import {
  getSetup,
  sendWrite,
  setupKey,
  type SetupWrite,
  type StationsCaller,
} from './stations-api';

export function useSetup(caller: StationsCaller): ReturnType<typeof useQuery<KitchenSetup>> {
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
export function useSetupWrite(
  caller: StationsCaller,
): ReturnType<typeof useMutation<KitchenSetup, Error, SetupWrite>> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (write: SetupWrite) => sendWrite(caller, write),
    onSuccess: (setup) => {
      client.setQueryData(setupKey(caller), setup);
    },
    onError: () => client.invalidateQueries({ queryKey: setupKey(caller) }),
  });
}

/** Fire-and-report writes of the list: a toast either way, one write at a time. */
export function useSetupRunner(
  caller: StationsCaller,
  report: { say: (text: string, tone?: 'success' | 'danger') => void; settled: () => void },
): { run: (write: SetupWrite, success: string) => void; busy: boolean } {
  const mutation = useSetupWrite(caller);
  function run(write: SetupWrite, success: string): void {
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
