import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { QrLoadError } from './QrLoadError';
import { TableQrContent } from './TableQrContent';
import { TableQrToolbar } from './TableQrToolbar';
import { getTableQr, qrQueryKey, type QrCaller } from './table-qr-api';

export type TableQrScreenProps = {
  caller: QrCaller;
  /** The branch name, used as the default card title. */
  branchName: string;
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

/** A51: choose tables, issue their QR codes and print the cards. */
export function TableQrScreen({ caller, branchName, frame }: TableQrScreenProps): ReactNode {
  const list = useQuery({
    queryKey: qrQueryKey(caller),
    queryFn: ({ signal }) => getTableQr(caller, signal),
    retry: false,
  });
  if (list.isSuccess) {
    return (
      <TableQrContent
        key={caller.branchId}
        {...{ caller, branchName, frame }}
        enabled={list.data.enabled}
        tables={list.data.tables}
      />
    );
  }
  return frame(
    <TableQrToolbar disabled onPrint={() => undefined} />,
    list.isError ? (
      <QrLoadError
        busy={list.isFetching}
        retry={() => {
          void list.refetch();
        }}
      />
    ) : (
      <p role="status">{t('loading')}</p>
    ),
  );
}
