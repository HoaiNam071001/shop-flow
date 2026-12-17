import { Injectable } from '@nestjs/common';
import { type Prisma } from '@prisma/client';
import { OPEN_ORDER_STATUSES, type KitchenTicket } from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import { loadKitchenQueue } from './kitchen-queue.query';
import { orderCode } from './order-code';
import {
  StaleWrite,
  busyTable,
  isUniqueViolation,
  nextNumber,
  writeChange,
  writeItems,
} from './order-writes';
import { ORDER_INCLUDE, toRecord } from './orders.rows';
import {
  OrderStore,
  type BranchInfo,
  type KitchenQueueRequest,
  type NewOrder,
  type OrderChange,
  type OrderPageRequest,
  type OrderRecord,
  type OrderWrite,
  type SplitBill,
} from './orders.types';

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
    const [found] = await this.findAll(this.prisma, organizationId, [id]);
    return found ?? null;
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
        const seq = await nextNumber(tx, input.branch.id, input.day);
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
    const saved = await this.applyAll(organizationId, [{ id, change }]);
    return saved?.[0] ?? null;
  }

  async applyAll(organizationId: string, writes: OrderWrite[]): Promise<OrderRecord[] | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        for (const write of writes) {
          if (!(await writeChange(tx, organizationId, write.id, write.change))) {
            throw new StaleWrite();
          }
        }
        return this.findAll(
          tx,
          organizationId,
          writes.map((write) => write.id),
        );
      });
    } catch (error) {
      return this.afterWriteError(error, writes);
    }
  }

  async split(input: SplitBill): Promise<{ order: OrderRecord; split: OrderRecord } | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const { source, bill } = input;
        if (!(await writeChange(tx, input.organizationId, source.id, source.change))) {
          throw new StaleWrite();
        }
        const seq = await nextNumber(tx, input.branch.id, input.day);
        const { createItems, adoptItems, ...fields } = bill;
        const created = await tx.order.create({
          data: {
            ...fields,
            organizationId: input.organizationId,
            branchId: input.branch.id,
            code: orderCode(input.branch.code, input.day, seq),
            createdById: input.createdById,
          },
          select: { id: true },
        });
        await writeItems(tx, created.id, {
          createItems,
          adoptItems,
          updateItems: [],
          deleteItemIds: [],
        });
        const [order, split] = await this.findAll(tx, input.organizationId, [
          source.id,
          created.id,
        ]);
        if (!order || !split) {
          throw new Error('Split orders vanished inside their transaction');
        }
        return { order, split };
      });
    } catch (error) {
      if (error instanceof StaleWrite) {
        return null;
      }
      throw error;
    }
  }

  async findByItem(organizationId: string, itemId: string): Promise<OrderRecord | null> {
    const row = await this.prisma.order.findFirst({
      where: { organizationId, items: { some: { id: itemId } } },
      include: ORDER_INCLUDE,
    });
    return row ? toRecord(row) : null;
  }

  kitchenQueue(organizationId: string, request: KitchenQueueRequest): Promise<KitchenTicket[]> {
    return loadKitchenQueue(this.prisma, organizationId, request);
  }

  async splitsOf(organizationId: string, orderId: string): Promise<OrderRecord[]> {
    const rows = await this.prisma.order.findMany({
      where: { organizationId, splitFromId: orderId, status: { in: [...OPEN_ORDER_STATUSES] } },
      include: ORDER_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map(toRecord);
  }

  private async findAll(db: Tx, organizationId: string, ids: string[]): Promise<OrderRecord[]> {
    const rows = await db.order.findMany({
      where: { organizationId, id: { in: ids } },
      include: ORDER_INCLUDE,
    });
    const records = rows.map(toRecord);
    return ids.flatMap((id) => records.filter((record) => record.id === id));
  }

  /** A stale version rolls everything back; moving onto a busy table is a `TableBusyError`. */
  private async afterWriteError(error: unknown, writes: OrderWrite[]): Promise<null> {
    if (error instanceof StaleWrite) {
      return null;
    }
    const tableId = writes.find((write) => write.change.order.tableId)?.change.order.tableId;
    if (isUniqueViolation(error) && tableId) {
      throw (await busyTable(this.prisma, tableId)) ?? error;
    }
    throw error;
  }

  /** A unique violation on create: a busy table, or the same `clientId` sent twice at once. */
  private async afterDuplicate(error: unknown, input: NewOrder): Promise<OrderRecord> {
    if (!isUniqueViolation(error)) {
      throw error;
    }
    if (input.clientId) {
      const same = await this.findByClientId(input.branch.id, input.clientId);
      if (same) {
        return same;
      }
    }
    throw (input.tableId ? await busyTable(this.prisma, input.tableId) : null) ?? error;
  }
}
