import { type Prisma } from '@prisma/client';
import { type KitchenTicket } from '@shopflow/contracts';

import { type PrismaService } from '@/prisma/prisma.service';

import { type KitchenQueueRequest } from './orders.types';

/** Enough lines for `maxTickets` busy tickets; the queue is cut by tickets, not lines. */
const LINES_PER_TICKET_MAX = 50;

const LINE_SELECT = {
  id: true,
  name: true,
  quantity: true,
  note: true,
  status: true,
  stationId: true,
  sentAt: true,
  readyAt: true,
  batch: true,
  modifiers: { select: { name: true }, orderBy: { sort: 'asc' } },
  order: {
    select: {
      id: true,
      code: true,
      channel: true,
      tableId: true,
      note: true,
      table: { select: { code: true } },
    },
  },
} satisfies Prisma.OrderItemSelect;

type LineRow = Prisma.OrderItemGetPayload<{ select: typeof LINE_SELECT }>;

export async function loadKitchenQueue(
  prisma: PrismaService,
  organizationId: string,
  request: KitchenQueueRequest,
): Promise<KitchenTicket[]> {
  const rows = await prisma.orderItem.findMany({
    where: {
      order: { organizationId, branchId: request.branchId },
      ...(request.stationId === undefined ? {} : { stationId: request.stationId }),
      OR: [
        { status: { in: ['sent', 'preparing'] } },
        { status: 'ready', readyAt: { gte: request.readySince } },
      ],
    },
    select: LINE_SELECT,
    orderBy: [{ sentAt: 'asc' }, { sort: 'asc' }],
    take: request.maxTickets * LINES_PER_TICKET_MAX,
  });
  return groupTickets(rows).slice(0, request.maxTickets);
}

/** One ticket per (order, batch), in the order the lines arrive (oldest send first). */
export function groupTickets(rows: readonly LineRow[]): KitchenTicket[] {
  const tickets = new Map<string, KitchenTicket>();
  for (const row of rows) {
    if (row.batch === null || row.sentAt === null) {
      continue;
    }
    const key = `${row.order.id}:${String(row.batch)}`;
    const ticket = tickets.get(key) ?? {
      orderId: row.order.id,
      orderCode: row.order.code,
      channel: row.order.channel,
      tableId: row.order.tableId,
      tableCode: row.order.table?.code ?? null,
      orderNote: row.order.note,
      batch: row.batch,
      sentAt: row.sentAt.toISOString(),
      items: [],
    };
    ticket.items.push({
      id: row.id,
      name: row.name,
      quantity: row.quantity,
      modifiers: row.modifiers,
      note: row.note,
      status: row.status,
      stationId: row.stationId,
      sentAt: row.sentAt.toISOString(),
      readyAt: row.readyAt?.toISOString() ?? null,
    });
    tickets.set(key, ticket);
  }
  return [...tickets.values()];
}
