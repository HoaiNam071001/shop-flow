import type { TableQr } from '@shopflow/contracts';
import { useState } from 'react';

import { tf } from '@/i18n';

import type { useTableQrWrites } from './use-table-qr-writes';

type Writes = ReturnType<typeof useTableQrWrites>;

/** Issuing a table's QR: a new one at once, a replacement only after the user confirms. */
type Reissue = {
  asking: TableQr | undefined;
  cancel: () => void;
  issue: (table: TableQr) => void;
  request: (table: TableQr) => void;
};

export function useReissue(writes: Writes, notify: (text: string) => void): Reissue {
  const [asking, setAsking] = useState<TableQr>();
  const issue = (table: TableQr): void => {
    writes.issue.mutate(table.id, {
      onSuccess: () => {
        notify(tf(table.token ? 'qr.reissued' : 'qr.issued', { code: table.code }));
        setAsking(undefined);
      },
    });
  };
  return {
    asking,
    cancel: () => {
      setAsking(undefined);
    },
    issue,
    request: (table) => {
      if (table.token) {
        setAsking(table);
      } else {
        issue(table);
      }
    },
  };
}
