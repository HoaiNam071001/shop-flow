import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

import { issueTableQr, qrQueryKey, setQrEnabled, type QrCaller } from './table-qr-api';

type Writes = {
  issue: UseMutationResult<unknown, Error, string>;
  enable: UseMutationResult<unknown, Error, boolean>;
};

/** Issuing or replacing a table token, and the branch QR switch. Both refresh the list. */
export function useTableQrWrites(caller: QrCaller): Writes {
  const client = useQueryClient();
  const refresh = (): Promise<void> => client.invalidateQueries({ queryKey: qrQueryKey(caller) });
  return {
    issue: useMutation({
      mutationFn: (tableId: string) => issueTableQr(caller, tableId),
      onSuccess: refresh,
    }),
    enable: useMutation({
      mutationFn: (enabled: boolean) => setQrEnabled(caller, enabled),
      onSuccess: refresh,
    }),
  };
}
