import { Injectable } from '@nestjs/common';
import {
  ORDER_ITEMS_MAX,
  PERMISSIONS,
  isOrderOpen,
  type MergeOrder,
  type Order,
  type SplitOrder,
  type SplitResult,
  type TransferOrder,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS, AuditService, type AuditAction } from '@/modules/audit';
import { type AuthContext } from '@/modules/auth';

import { OrderAccess } from './order-access';
import { planMerge, planSplit } from './order-bills';
import { businessDay } from './order-code';
import { conflict, invalid, notFound, staleVersion } from './order-errors';
import { toOrder } from './orders.mapper';
import { OrderStore, TableBusyError, type OrderRecord, type OrderWrite } from './orders.types';

/**
 * Bills split off a merged order need a new main order: the target when they share its table,
 * else the first of them becomes the main order of their table.
 */
function adoptSplits(splits: OrderRecord[], target: OrderRecord): OrderWrite[] {
  const sameTable = target.tableId !== null && splits[0]?.tableId === target.tableId;
  const main = sameTable ? target.id : splits[0]?.id;
  return splits.map((split) => ({
    id: split.id,
    change: {
      expectedVersion: split.version,
      order: {
        subtotal: split.subtotal,
        taxTotal: split.taxTotal,
        total: split.total,
        splitFromId: split.id === main ? null : (main ?? null),
      },
      createItems: [],
      updateItems: [],
      deleteItemIds: [],
    },
  }));
}

/** Transfer to another table, merge two orders, split a bill. All need `order.edit`. */
@Injectable()
export class OrderBillsService {
  constructor(
    private readonly access: OrderAccess,
    private readonly store: OrderStore,
    private readonly audit: AuditService,
  ) {}

  /** Moves the order to a free table. A main order takes its split bills along. */
  async transfer(auth: AuthContext, id: string, input: TransferOrder): Promise<Order> {
    const order = await this.openAt(auth, id, input.version);
    if (order.channel !== 'dine_in' || order.tableId === input.tableId) {
      throw conflict('Only a dine-in order can move, to another table');
    }
    if (!(await this.store.tableIsUsable(auth.organizationId, order.branchId, input.tableId))) {
      throw notFound('Table');
    }
    const splits =
      order.splitFromId === null ? await this.store.splitsOf(auth.organizationId, order.id) : [];
    const move = (o: OrderRecord, splitFromId: string | null): OrderWrite => ({
      id: o.id,
      change: {
        expectedVersion: o.version,
        order: {
          subtotal: o.subtotal,
          taxTotal: o.taxTotal,
          total: o.total,
          tableId: input.tableId,
          splitFromId,
        },
        createItems: [],
        updateItems: [],
        deleteItemIds: [],
      },
    });
    const writes = [move(order, null), ...splits.map((split) => move(split, order.id))];
    try {
      const [saved] = await this.access.commitAll(auth, writes);
      return toOrder(
        await this.recorded(auth, AUDIT_ACTIONS.ORDER_TRANSFERRED, saved ?? order, {
          from: order.tableId,
        }),
      );
    } catch (error) {
      if (error instanceof TableBusyError) {
        throw conflict(error.message, { openOrderId: error.openOrderId });
      }
      throw error;
    }
  }

  /** Moves every line of the source order into this one; the source closes as `merged`. */
  async merge(auth: AuthContext, id: string, input: MergeOrder): Promise<Order> {
    if (input.sourceOrderId === id) {
      throw invalid('An order cannot be merged into itself', [{ path: 'sourceOrderId' }]);
    }
    const target = await this.openAt(auth, id, input.version);
    const source = await this.openAt(auth, input.sourceOrderId, input.sourceVersion);
    if (source.branchId !== target.branchId) {
      throw notFound('Order');
    }
    if (target.items.length + source.items.length > ORDER_ITEMS_MAX) {
      throw conflict('The merged order would have too many lines');
    }
    const plan = planMerge(target, source);
    const orphans = (await this.store.splitsOf(auth.organizationId, source.id)).filter(
      (split) => split.id !== target.id,
    );
    // The source closes first: the one-main-order-per-table index is checked statement by statement.
    const saved = await this.access.commitAll(auth, [
      { id: source.id, change: plan.source },
      { id: target.id, change: plan.target },
      ...adoptSplits(orphans, target),
    ]);
    const merged = saved.find((order) => order.id === target.id) ?? target;
    return toOrder(
      await this.recorded(auth, AUDIT_ACTIONS.ORDER_MERGED, merged, { sourceOrderId: source.id }),
    );
  }

  /** Moves the chosen units into a new bill at the same table. */
  async split(auth: AuthContext, id: string, input: SplitOrder): Promise<SplitResult> {
    const order = await this.openAt(auth, id, input.version);
    const branch = await this.store.branch(auth.organizationId, order.branchId);
    if (!branch) {
      throw notFound('Branch');
    }
    const plan = planSplit(order, input.items);
    const result = await this.store.split({
      organizationId: auth.organizationId,
      branch,
      day: businessDay(new Date(), branch.timezone),
      createdById: auth.userId,
      source: { id: order.id, change: plan.source },
      bill: {
        ...plan.totals,
        channel: order.channel,
        tableId: order.tableId,
        status: order.status,
        lastBatch: order.lastBatch,
        pricesIncludeTax: order.pricesIncludeTax,
        splitFromId: order.splitFromId ?? order.id,
        createItems: plan.createItems,
        adoptItems: plan.adoptItems,
      },
    });
    if (!result) {
      throw staleVersion();
    }
    this.access.publish(result.order, result.split);
    await this.recorded(auth, AUDIT_ACTIONS.ORDER_SPLIT, result.order, {
      splitOrderId: result.split.id,
    });
    return { order: toOrder(result.order), split: toOrder(result.split) };
  }

  private async openAt(auth: AuthContext, id: string, version: number): Promise<OrderRecord> {
    const order = await this.access.loadAt(auth, id, version, PERMISSIONS.ORDER_EDIT);
    if (!isOrderOpen(order.status)) {
      throw conflict('The order is closed');
    }
    return order;
  }

  private async recorded(
    auth: AuthContext,
    action: AuditAction,
    order: OrderRecord,
    extra: Record<string, unknown>,
  ): Promise<OrderRecord> {
    await this.audit.record({
      organizationId: auth.organizationId,
      branchId: order.branchId,
      actorId: auth.userId,
      action,
      resourceType: 'order',
      resourceId: order.id,
      after: { status: order.status, version: order.version, ...extra },
    });
    return order;
  }
}
