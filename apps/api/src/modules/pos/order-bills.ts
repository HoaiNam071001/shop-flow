import {
  OPEN_ORDER_STATUSES,
  type OrderItem,
  type OrderStatus,
  type SplitOrderLine,
} from '@shopflow/contracts';

import { invalid } from './order-errors';
import { orderTotals, patchOf, priceLine } from './order-lines';
import {
  type AdoptedItem,
  type NewOrderItem,
  type OrderChange,
  type OrderRecord,
} from './orders.types';

/** The least advanced of two open statuses, so unfinished kitchen work stays visible. */
export function mergedStatus(a: OrderStatus, b: OrderStatus): OrderStatus {
  const rank = (status: OrderStatus): number =>
    OPEN_ORDER_STATUSES.findIndex((open) => open === status);
  if (a === 'draft' || b === 'draft') {
    return a === 'draft' ? b : a;
  }
  return rank(a) <= rank(b) ? a : b;
}

function sumGuests(a: number | null, b: number | null): number | null {
  if (a === null || b === null) {
    return a ?? b;
  }
  return a + b;
}

/** Moves every line of `source` into `target`; sent batches are renumbered after the target's. */
export function planMerge(
  target: OrderRecord,
  source: OrderRecord,
): { target: OrderChange; source: OrderChange } {
  const moved = source.items.map((item, index) => ({
    ...item,
    batch: item.batch === null ? null : item.batch + target.lastBatch,
    sort: target.items.length + index,
  }));
  const becomesMain =
    source.splitFromId === null && source.tableId !== null && source.tableId === target.tableId;
  return {
    target: {
      expectedVersion: target.version,
      order: {
        ...orderTotals([...target.items, ...moved], target.pricesIncludeTax),
        status: mergedStatus(target.status, source.status),
        lastBatch: target.lastBatch + source.lastBatch,
        guestCount: sumGuests(target.guestCount, source.guestCount),
        ...(becomesMain ? { splitFromId: null } : {}),
      },
      createItems: [],
      updateItems: [],
      deleteItemIds: [],
      adoptItems: moved.map(({ id, batch, sort }) => ({ id, batch, sort, fromOrderId: source.id })),
    },
    source: {
      expectedVersion: source.version,
      order: { subtotal: 0, taxTotal: 0, total: 0, status: 'merged', mergedIntoId: target.id },
      createItems: [],
      updateItems: [],
      deleteItemIds: [],
    },
  };
}

export type SplitPlan = {
  source: OrderChange;
  createItems: NewOrderItem[];
  adoptItems: AdoptedItem[];
  totals: OrderChange['order'];
};

function copyLine(
  item: OrderItem,
  quantity: number,
  sort: number,
  inclusive: boolean,
): NewOrderItem {
  const { id: _id, ...line } = item;
  return { ...line, quantity, ...priceLine({ ...item, quantity }, inclusive), sort };
}

type SplitParts = {
  kept: OrderItem[];
  updated: OrderItem[];
  moved: OrderItem[];
  createItems: NewOrderItem[];
  adoptItems: AdoptedItem[];
};

/** Sorts one line into what stays, what moves whole (same id) and what is copied in part. */
function splitLine(parts: SplitParts, order: OrderRecord, item: OrderItem, quantity: number): void {
  if (quantity > item.quantity) {
    throw invalid('Cannot move more than the line holds', [{ path: 'items', itemId: item.id }]);
  }
  const sort = parts.moved.length;
  if (quantity === item.quantity) {
    parts.adoptItems.push({ id: item.id, fromOrderId: order.id, batch: item.batch, sort });
    parts.moved.push(item);
    return;
  }
  if (quantity === 0) {
    parts.kept.push(item);
    return;
  }
  const left = item.quantity - quantity;
  const stay = {
    ...item,
    quantity: left,
    ...priceLine({ ...item, quantity: left }, order.pricesIncludeTax),
  };
  const copy = copyLine(item, quantity, sort, order.pricesIncludeTax);
  parts.kept.push(stay);
  parts.updated.push(stay);
  parts.createItems.push(copy);
  parts.moved.push({ ...copy, id: item.id });
}

/** Moves the chosen units into a new bill. Whole lines keep their id; partial ones are copied. */
export function planSplit(order: OrderRecord, lines: readonly SplitOrderLine[]): SplitPlan {
  const moving = new Map(lines.map((line) => [line.itemId, line.quantity]));
  const unknown = lines.find((line) => !order.items.some((item) => item.id === line.itemId));
  if (unknown) {
    throw invalid('Unknown order line', [{ path: 'items', itemId: unknown.itemId }]);
  }
  const parts: SplitParts = { kept: [], updated: [], moved: [], createItems: [], adoptItems: [] };
  for (const item of order.items) {
    splitLine(parts, order, item, moving.get(item.id) ?? 0);
  }
  if (parts.kept.length === 0) {
    throw invalid('At least one line must stay on the order', [{ path: 'items' }]);
  }
  return {
    createItems: parts.createItems,
    adoptItems: parts.adoptItems,
    totals: orderTotals(parts.moved, order.pricesIncludeTax),
    source: {
      expectedVersion: order.version,
      order: orderTotals(parts.kept, order.pricesIncludeTax),
      createItems: [],
      updateItems: parts.updated.map(patchOf),
      deleteItemIds: [],
    },
  };
}
