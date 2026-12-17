import { type Prisma } from '@prisma/client';

import { type NewOrderItem, type OrderRecord } from './orders.types';

export const ORDER_INCLUDE = {
  items: {
    orderBy: { sort: 'asc' },
    include: { modifiers: { orderBy: { sort: 'asc' } } },
  },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

export function toRecord(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    organizationId: row.organizationId,
    branchId: row.branchId,
    code: row.code,
    channel: row.channel,
    status: row.status,
    tableId: row.tableId,
    guestCount: row.guestCount,
    note: row.note,
    pricesIncludeTax: row.pricesIncludeTax,
    subtotal: row.subtotal,
    taxTotal: row.taxTotal,
    total: row.total,
    version: row.version,
    lastBatch: row.lastBatch,
    mergedIntoId: row.mergedIntoId,
    splitFromId: row.splitFromId,
    createdAt: row.createdAt.toISOString(),
    items: row.items.map((item) => ({
      id: item.id,
      variantId: item.variantId,
      sku: item.sku,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      modifiers: item.modifiers.map(({ modifierId, name, priceDelta }) => ({
        modifierId,
        name,
        priceDelta,
      })),
      lineTotal: item.lineTotal,
      taxRateBps: item.taxRateBps,
      taxAmount: item.taxAmount,
      note: item.note,
      status: item.status,
      batch: item.batch,
      stationId: item.stationId,
      sentAt: item.sentAt?.toISOString() ?? null,
      readyAt: item.readyAt?.toISOString() ?? null,
    })),
  };
}

/** Prisma data for a new line of `orderId`, with its modifier snapshots. */
export function itemData(orderId: string, item: NewOrderItem): Prisma.OrderItemCreateArgs['data'] {
  const { modifiers, ...line } = item;
  return {
    ...line,
    orderId,
    modifiers: {
      create: modifiers.map((modifier, sort) => ({ ...modifier, sort })),
    },
  };
}
