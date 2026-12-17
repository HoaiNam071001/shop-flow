import { type KitchenTicket, type OrderItem } from '@shopflow/contracts';

import { type KitchenQueueRequest, type OrderRecord } from '@/modules/pos/orders.types';

import { type PosWorld } from './pos-world';

function isQueued(item: OrderItem, request: KitchenQueueRequest): boolean {
  if (request.stationId !== undefined && item.stationId !== request.stationId) {
    return false;
  }
  if (item.status === 'ready') {
    return item.readyAt !== null && new Date(item.readyAt) >= request.readySince;
  }
  return item.status === 'sent' || item.status === 'preparing';
}

function ticketOf(
  world: PosWorld,
  order: OrderRecord,
  batch: number,
  sentAt: string,
): KitchenTicket {
  return {
    orderId: order.id,
    orderCode: order.code,
    channel: order.channel,
    tableId: order.tableId,
    tableCode: world.tables.find((t) => t.id === order.tableId)?.code ?? null,
    orderNote: order.note,
    batch,
    sentAt,
    items: [],
  };
}

/** The same tickets the DB query builds: one per (order, batch), oldest send first. */
export function memoryKitchenQueue(
  world: PosWorld,
  orders: readonly OrderRecord[],
  request: KitchenQueueRequest,
): KitchenTicket[] {
  const lines = orders
    .filter((o) => o.branchId === request.branchId)
    .flatMap((order) => order.items.map((item) => ({ order, item })))
    .filter(({ item }) => isQueued(item, request))
    .sort((a, b) => (a.item.sentAt ?? '').localeCompare(b.item.sentAt ?? ''));
  const tickets = new Map<string, KitchenTicket>();
  for (const { order, item } of lines) {
    if (item.batch === null || item.sentAt === null) {
      continue;
    }
    const key = `${order.id}:${String(item.batch)}`;
    const ticket = tickets.get(key) ?? ticketOf(world, order, item.batch, item.sentAt);
    const { id, name, quantity, note, status, stationId, sentAt, readyAt } = item;
    ticket.items.push({
      id,
      name,
      quantity,
      note,
      status,
      stationId,
      sentAt,
      readyAt,
      modifiers: item.modifiers.map((m) => ({ name: m.name })),
    });
    tickets.set(key, ticket);
  }
  return [...tickets.values()].slice(0, request.maxTickets);
}
