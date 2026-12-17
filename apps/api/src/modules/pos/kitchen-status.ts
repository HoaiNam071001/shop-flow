import {
  isOrderOpen,
  type OrderItem,
  type OrderItemStatus,
  type OrderStatus,
} from '@shopflow/contracts';

import { orderTotals, patchOf } from './order-lines';
import { type OrderChange, type OrderRecord } from './orders.types';

/** Lines the kitchen has: sent and not voided. */
const KITCHEN_LINES: readonly OrderItemStatus[] = ['sent', 'preparing', 'ready', 'served'];
const STARTED: readonly OrderItemStatus[] = ['preparing', 'ready', 'served'];
const DONE: readonly OrderItemStatus[] = ['ready', 'served'];

/**
 * The order status its lines imply: all served → served, all done → ready, any started →
 * in_progress, else confirmed. A closed order, or one with nothing sent, keeps its status.
 */
export function deriveOrderStatus(
  current: OrderStatus,
  items: readonly Pick<OrderItem, 'status'>[],
): OrderStatus {
  const lines = items.filter((item) => KITCHEN_LINES.includes(item.status));
  if (!isOrderOpen(current) || lines.length === 0) {
    return current;
  }
  if (lines.every((item) => item.status === 'served')) {
    return 'served';
  }
  if (lines.every((item) => DONE.includes(item.status))) {
    return 'ready';
  }
  return lines.some((item) => STARTED.includes(item.status)) ? 'in_progress' : 'confirmed';
}

/** One line in a new kitchen status; `readyAt` is set when it first becomes ready. */
export function withKitchenStatus(
  item: OrderItem,
  status: OrderItemStatus,
  now: string,
): OrderItem {
  const done = DONE.includes(status);
  return { ...item, status, readyAt: done ? (item.readyAt ?? now) : null };
}

/** The change that writes `items` (already moved) and the status they imply. */
export function kitchenChange(order: OrderRecord, items: readonly OrderItem[]): OrderChange {
  const byId = new Map(items.map((item) => [item.id, item]));
  const next = order.items.map((item) => byId.get(item.id) ?? item);
  return {
    expectedVersion: order.version,
    order: {
      ...orderTotals(next, order.pricesIncludeTax),
      status: deriveOrderStatus(order.status, next),
    },
    createItems: [],
    updateItems: items.map(patchOf),
    deleteItemIds: [],
  };
}

/** What an order-level status move does to the lines still in the kitchen. */
const ORDER_TO_LINES: Partial<
  Record<OrderStatus, { from: OrderItemStatus[]; to: OrderItemStatus }>
> = {
  in_progress: { from: ['sent'], to: 'preparing' },
  ready: { from: ['sent', 'preparing'], to: 'ready' },
  served: { from: ['sent', 'preparing', 'ready'], to: 'served' },
};

/** Moves every matching line for an order-level status change (the POS shortcut). */
export function linesForOrderStatus(
  order: OrderRecord,
  status: OrderStatus,
  now: string,
): OrderItem[] {
  const rule = ORDER_TO_LINES[status];
  if (!rule) {
    return [];
  }
  return order.items
    .filter((item) => rule.from.includes(item.status))
    .map((item) => withKitchenStatus(item, rule.to, now));
}

/** Sends every pending line as the next batch, each to its routed station. */
export function sendChange(
  order: OrderRecord,
  stations: ReadonlyMap<string, string | null>,
  now: string,
): OrderChange | null {
  const pending = order.items.filter((item) => item.status === 'pending');
  if (!pending.length) {
    return null;
  }
  const batch = order.lastBatch + 1;
  const send = (item: OrderItem): OrderItem => ({
    ...item,
    status: 'sent',
    batch,
    sentAt: now,
    stationId: stations.get(item.variantId) ?? null,
  });
  const sent = order.items.map((item) => (item.status === 'pending' ? send(item) : item));
  return {
    expectedVersion: order.version,
    order: {
      ...orderTotals(sent, order.pricesIncludeTax),
      lastBatch: batch,
      status: order.status === 'draft' ? 'confirmed' : deriveOrderStatus(order.status, sent),
    },
    createItems: [],
    updateItems: pending.map((item) => patchOf(send(item))),
    deleteItemIds: [],
  };
}
