import { isOrderOpen } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import type { DialogProps } from './BillActions';
import { useTables, useOrders } from './bills-data';

export function MergeDialog({
  controls: { order, busy, submit },
  access,
  close,
}: DialogProps): ReactNode {
  const tables = useTables(access, order.branchId);
  const orders = useOrders(access, order.branchId);
  if (tables.isError || orders.isError) {
    return <p role="alert">{t('auth.error.generic')}</p>;
  }
  if (tables.isPending || orders.isPending || orders.isFetching || tables.isFetching) {
    return t('loading');
  }
  const codes = new Map(tables.data.map((x) => [x.id, x.code]));
  const list = orders.data.filter((x) => x.id !== order.id && isOrderOpen(x.status));
  if (!list.length) {
    return t('noData');
  }
  return (
    <div className="pos-row">
      {list.map((x) => (
        <Button
          key={x.id}
          disabled={busy}
          onClick={() => {
            submit({ sourceOrderId: x.id, sourceVersion: x.version }, close);
          }}
        >
          {x.tableId ? codes.get(x.tableId) : t('away')} · {x.code} · {formatMoney(x.total)}
        </Button>
      ))}
    </div>
  );
}
