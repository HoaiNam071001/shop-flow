import type { ReactNode } from 'react';

import { t } from '@/i18n';

import type { DialogProps } from './BillActions';
import { Zones } from './Zones';
import { useTables } from './bills-data';

export function TransferDialog({
  controls: { order, busy, submit },
  access,
  close,
}: DialogProps): ReactNode {
  const query = useTables(access, order.branchId);
  if (query.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  if (query.isFetching || query.isPending) {
    return t('loading');
  }
  const list = query.data.filter(
    (x) => x.isActive && x.openOrderIds.length === 0 && x.id !== order.tableId,
  );
  if (!list.length) {
    return t('noData');
  }
  return (
    <Zones
      list={list}
      busy={busy}
      start={(tableId) => {
        submit({ tableId }, close);
      }}
    />
  );
}
