import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OPEN_ORDER_STATUSES } from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import { orderCode } from './order-code';
import { ORDER_INCLUDE, itemData, toRecord } from './orders.rows';
import {
  OrderStore,
  TableBusyError,
  type BranchInfo,
  type NewOrder,
  type OrderChange,
  type OrderPageRequest,
  type OrderRecord,
} from './orders.types';

const UNIQUE_VIOLATION = 'P2002';
type Tx = Prisma.TransactionClient;

@Injectable()
export class OrdersRepository extends OrderStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async branch(organizationId: string, branchId: string): Promise<BranchInfo | null> {
    return this.prisma.branch.findFirst({
      where: { id: branchId, organizationId },
      select: { id: true, code: true, timezone: true, pricesIncludeTax: true },
    });
  }

  async tableIsUsable(organizationId: string, branchId: string, tableId: string): Promise<boolean> {
    const count = await this.prisma.posTable.count({
      where: { id: tableId, organizationId, branchId, isActive: true },
    });
    return count > 0;
  }

  async find(organizationId: string, id: string): Promise<OrderRecord | null> {
    return this.findWith(this.prisma, organizationId, id);
  }

  async findByClientId(branchId: string, clientId: string): Promise<OrderRecord | null> {
    const row = await this.prisma.order.findUnique({
      where: { branchId_clientId: { branchId, clientId } },
      include: ORDER_INCLUDE,
    });
    return row ? toRecord(row) : null;
  }

  /** Newest first: ids are UUIDv7, so id order is creation order. */
  async list(organizationId: string, page: OrderPageRequest): Promise<OrderRecord[]> {
    const rows = await this.prisma.order.findMany({
      where: {
        organizationId,
        branchId: page.branchId,
        ...(page.status === undefined ? {} : { status: page.status }),
        ...(page.tableId === undefined ? {} : { tableId: page.tableId }),
        ...(page.after === undefined ? {} : { id: { lt: page.after } }),
      },
      include: ORDER_INCLUDE,
      orderBy: { id: 'desc' },
      take: page.take,
    });
    return rows.map(toRecord);
  }

  /**
   * Numbers the order from the branch's daily sequence and inserts it in one transaction.
   * The open-order-per-table index turns a race on the same table into `TableBusyError`.
   */
  async create(input: NewOrder): Promise<OrderRecord> {
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const seq = await this.nextNumber(tx, input.branch.id, input.day);
        return tx.order.create({
          data: {
            organizationId: input.organizationId,
            branchId: input.branch.id,
            code: orderCode(input.branch.code, input.day, seq),
            channel: input.channel,
            tableId: input.tableId,
            guestCount: input.guestCount,
            note: input.note,
            pricesIncludeTax: input.branch.pricesIncludeTax,
            clientId: input.clientId,
            createdById: input.createdById,
          },
          include: ORDER_INCLUDE,
        });
      });
      return toRecord(row);
    } catch (error) {
      return this.afterDuplicate(error, input);
    }
  }

  async apply(
    organizationId: string,
    id: string,
    change: OrderChange,
  ): Promise<OrderRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, organizationId, version: change.expectedVersion },
        data: { ...change.order, version: { increment: 1 } },
      });
      if (updated.count === 0) {
        return null;
      }
      if (change.deleteItemIds.length > 0) {
        await tx.orderItem.deleteMany({ where: { orderId: id, id: { in: change.deleteItemIds } } });
      }
      for (const { id: itemId, ...patch } of change.updateItems) {
        await tx.orderItem.update({ where: { id: itemId, orderId: id }, data: patch });
      }
      for (const item of change.createItems) {
        await tx.orderItem.create({ data: itemData(id, item) });
      }
      return this.findWith(tx, organizationId, id);
    });
  }

  private async findWith(db: Tx, organizationId: string, id: string): Promise<OrderRecord | null> {
    const row = await db.order.findFirst({ where: { id, organizationId }, include: ORDER_INCLUDE });
    return row ? toRecord(row) : null;
  }

  private async nextNumber(tx: Tx, branchId: string, day: string): Promise<number> {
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

  /** A unique violation on create: a busy table, or the same `clientId` sent twice at once. */
  private async afterDuplicate(error: unknown, input: NewOrder): Promise<OrderRecord> {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== UNIQUE_VIOLATION
    ) {
      throw error;
    }
    if (input.clientId) {
      const same = await this.findByClientId(input.branch.id, input.clientId);
      if (same) {
        return same;
      }
    }
    if (input.tableId) {
      const open = await this.prisma.order.findFirst({
        where: { tableId: input.tableId, status: { in: [...OPEN_ORDER_STATUSES] } },
        select: { id: true },
      });
      if (open) {
        throw new TableBusyError(open.id);
      }
    }
    throw error;
  }
}
