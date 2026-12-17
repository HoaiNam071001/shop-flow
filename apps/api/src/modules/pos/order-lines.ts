import { type OrderItem, type OrderItemModifier } from '@shopflow/contracts';
import { lineTax, multiplyMoney, sumMoney, taxTotals } from '@shopflow/utils';

import { type ItemPatch, type OrderChange } from './orders.types';

type Priced = Pick<OrderItem, 'unitPrice' | 'quantity' | 'taxRateBps'> & {
  modifiers: readonly OrderItemModifier[];
};

/** (unit price + modifiers) × quantity, and the tax of that line. */
export function priceLine(
  line: Priced,
  pricesIncludeTax: boolean,
): Pick<OrderItem, 'lineTotal' | 'taxAmount'> {
  const each = sumMoney([line.unitPrice, ...line.modifiers.map((modifier) => modifier.priceDelta)]);
  const lineTotal = multiplyMoney(each, line.quantity);
  return {
    lineTotal,
    taxAmount: lineTax({ amount: lineTotal, taxRateBps: line.taxRateBps }, pricesIncludeTax),
  };
}

/** Order totals from its lines; voided lines do not count. */
export function orderTotals(
  items: readonly Pick<OrderItem, 'lineTotal' | 'taxRateBps' | 'status'>[],
  pricesIncludeTax: boolean,
): OrderChange['order'] {
  const counted = items.filter((item) => item.status !== 'voided');
  return taxTotals(
    counted.map((item) => ({ amount: item.lineTotal, taxRateBps: item.taxRateBps })),
    pricesIncludeTax,
  );
}

export function patchOf(item: OrderItem): ItemPatch {
  const { id, quantity, note, lineTotal, taxAmount, status, batch, stationId, sentAt, readyAt } =
    item;
  return { id, quantity, note, lineTotal, taxAmount, status, batch, stationId, sentAt, readyAt };
}
