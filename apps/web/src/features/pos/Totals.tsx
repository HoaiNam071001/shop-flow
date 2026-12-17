import type { Order } from '@shopflow/contracts';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
export function Totals({ order }: { order: Order }): ReactNode {
  return (
    <>
      <div className="pos-between">
        {t('subtotal')}
        <span>{formatMoney(order.subtotal)}</span>
      </div>
      <div className="pos-between">
        {order.pricesIncludeTax ? t('vatIncluded') : t('vat')}
        <span>{formatMoney(order.taxTotal)}</span>
      </div>
      <strong className="pos-between">
        {t('total')}
        <span>{formatMoney(order.total)}</span>
      </strong>
    </>
  );
}
