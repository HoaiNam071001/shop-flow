import { Prisma } from '@prisma/client';
import { OPEN_ORDER_STATUSES } from '@shopflow/contracts';

import { notFound } from './order-errors';
import { itemData } from './orders.rows';
import { TableBusyError, type OrderChange } from './orders.types';

type Tx = Prisma.TransactionClient;
const UNIQUE_VIOLATION = 'P2002';

/** Thrown inside a transaction to roll it back when an order moved past its version. */
export class StaleWrite extends Error {
  constructor() {
    super('Order version changed');
    this.name = 'StaleWrite';
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION;
}

/** Locks a table against removal until its order assignment commits. */
export async function lockOrderTable(
  tx: Tx,
  organizationId: string,
  branchId: string,
  tableId?: string | null,
): Promise<void> {
  if (!tableId) {
    return;
  }
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "tables" WHERE id = ${tableId}::uuid AND organization_id = ${organizationId}::uuid
      AND branch_id = ${branchId}::uuid AND is_active
    FOR SHARE`;
  if (rows.length === 0) {
    throw notFound('Table');
  }
}

/** Writes one order change if the order is still at the expected version. */
export async function writeChange(
  tx: Tx,
  organizationId: string,
  id: string,
  change: OrderChange,
): Promise<boolean> {
  if (change.order.tableId) {
    const order = await tx.order.findUnique({
      where: { id, organizationId, version: change.expectedVersion },
      select: { branchId: true },
    });
    if (!order) {
      return false;
    }
    await lockOrderTable(tx, organizationId, order.branchId, change.order.tableId);
  }
  const updated = await tx.order.updateMany({
    where: { id, organizationId, version: change.expectedVersion },
    data: { ...change.order, version: { increment: 1 } },
  });
  if (updated.count === 0) {
    return false;
  }
  await writeItems(tx, id, change);
  return true;
}

type ItemWrites = Pick<OrderChange, 'createItems' | 'updateItems' | 'deleteItemIds' | 'adoptItems'>;

/** Line changes of order `id`: delete, update, create, then adopt lines of other orders. */
export async function writeItems(tx: Tx, id: string, change: ItemWrites): Promise<void> {
  if (change.deleteItemIds.length > 0) {
    await tx.orderItem.deleteMany({ where: { orderId: id, id: { in: change.deleteItemIds } } });
  }
  for (const { id: itemId, ...patch } of change.updateItems) {
    await tx.orderItem.update({ where: { id: itemId, orderId: id }, data: patch });
  }
  for (const item of change.createItems) {
    await tx.orderItem.create({ data: itemData(id, item) });
  }
  for (const { id: itemId, fromOrderId, batch, sort } of change.adoptItems ?? []) {
    await tx.orderItem.update({
      where: { id: itemId, orderId: fromOrderId },
      data: { orderId: id, batch, sort },
    });
  }
}

export async function nextNumber(tx: Tx, branchId: string, day: string): Promise<number> {
  const rows = await tx.$queryRaw<{ last_value: number }[]>`
    INSERT INTO order_sequences (branch_id, day, last_value)
    VALUES (${branchId}::uuid, ${day}, 1)
    ON CONFLICT (branch_id, day)
    DO UPDATE SET last_value = order_sequences.last_value + 1
    RETURNING last_value`;
  const value = rows[0]?.last_value;
  if (value === undefined) {
    throw new Error('Order sequence returned no row');
  }
  return value;
}

/** The main open order at a table, as a `TableBusyError`; null if the table is free. */
export async function busyTable(db: Tx, tableId: string): Promise<TableBusyError | null> {
  const open = await db.order.findFirst({
    where: { tableId, splitFromId: null, status: { in: [...OPEN_ORDER_STATUSES] } },
    select: { id: true },
  });
  return open ? new TableBusyError(open.id) : null;
}
