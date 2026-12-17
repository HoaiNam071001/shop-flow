import type { PosTable } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { openOrder } from './floor-utils';
type Props = { table: PosTable; busy: boolean; start: (id: string) => void };
export function TableTile({ table, busy, start }: Props): ReactNode {
  const first = table.openOrderIds[0];
  return (
    <button
      disabled={busy}
      data-active={Boolean(first)}
      onClick={() => {
        if (first) {
          openOrder(first);
        } else {
          start(table.id);
        }
      }}
    >
      <strong>{table.code}</strong>
      <span>{t(first ? 'busy' : 'free')}</span>
      {table.openOrderIds.length > 1 && (
        <span>{t('billCount').replace('{count}', String(table.openOrderIds.length))}</span>
      )}
    </button>
  );
}
