import { isOrderOpen, type KitchenTicket, type OrderItem } from '@shopflow/contracts';

import { orderCode } from '@/modules/pos/order-code';
import {
  OrderStore,
  TableBusyError,
  type BranchInfo,
  type KitchenQueueRequest,
  type NewOrder,
  type OrderChange,
  type OrderPageRequest,
  type OrderRecord,
  type OrderWrite,
  type SplitBill,
} from '@/modules/pos/orders.types';

import { memoryKitchenQueue } from './memory-kitchen-queue';
import { type PosWorld } from './pos-world';

const CREATED_AT = '2026-12-16T03:00:00.000Z';

/** OrderStore over plain arrays, with the same version check and open-table rule as the DB. */
export class MemoryOrderStore extends OrderStore {
  readonly orders: OrderRecord[] = [];
  private readonly sequences = new Map<string, number>();

  constructor(private readonly world: PosWorld) {
    super();
  }

  branch(organizationId: string, branchId: string): Promise<BranchInfo | null> {
    const found = this.world.branches.find(
      (b) => b.info.id === branchId && b.organizationId === organizationId,
    );
    return Promise.resolve(found ? structuredClone(found.info) : null);
  }

  tableIsUsable(organizationId: string, branchId: string, tableId: string): Promise<boolean> {
    return Promise.resolve(
      this.world.tables.some(
        (t) =>
          t.id === tableId &&
          t.branchId === branchId &&
          t.organizationId === organizationId &&
          t.isActive,
      ),
    );
  }

  find(organizationId: string, id: string): Promise<OrderRecord | null> {
    const found = this.orders.find((o) => o.id === id && o.organizationId === organizationId);
    return Promise.resolve(found ? structuredClone(found) : null);
  }

  findByItem(organizationId: string, itemId: string): Promise<OrderRecord | null> {
    const found = this.orders.find(
      (o) => o.organizationId === organizationId && o.items.some((i) => i.id === itemId),
    );
    return Promise.resolve(found ? structuredClone(found) : null);
  }

  kitchenQueue(organizationId: string, request: KitchenQueueRequest): Promise<KitchenTicket[]> {
    const orders = this.orders.filter((o) => o.organizationId === organizationId);
    return Promise.resolve(structuredClone(memoryKitchenQueue(this.world, orders, request)));
  }

  findByClientId(branchId: string, clientId: string): Promise<OrderRecord | null> {
    const found = this.orders.find(
      (o) => o.branchId === branchId && this.world.clientIds.get(o.id) === clientId,
    );
    return Promise.resolve(found ? structuredClone(found) : null);
  }

  list(organizationId: string, page: OrderPageRequest): Promise<OrderRecord[]> {
    const rows = this.orders
      .filter(
        (o) =>
          o.organizationId === organizationId &&
          o.branchId === page.branchId &&
          (page.status === undefined || o.status === page.status) &&
          (page.tableId === undefined || o.tableId === page.tableId) &&
          (page.after === undefined || o.id < page.after),
      )
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, page.take);
    return Promise.resolve(structuredClone(rows));
  }

  create(input: NewOrder): Promise<OrderRecord> {
    const busy = this.orders.find(
      (o) => input.tableId !== null && o.tableId === input.tableId && isOrderOpen(o.status),
    );
    if (busy) {
      return Promise.reject(new TableBusyError(busy.id));
    }
    const key = `${input.branch.id}:${input.day}`;
    const seq = (this.sequences.get(key) ?? 0) + 1;
    this.sequences.set(key, seq);
    const order: OrderRecord = {
      id: this.world.nextId(),
      organizationId: input.organizationId,
      branchId: input.branch.id,
      code: orderCode(input.branch.code, input.day, seq),
      channel: input.channel,
      status: 'draft',
      tableId: input.tableId,
      guestCount: input.guestCount,
      note: input.note,
      pricesIncludeTax: input.branch.pricesIncludeTax,
      subtotal: 0,
      taxTotal: 0,
      total: 0,
      version: 0,
      lastBatch: 0,
      mergedIntoId: null,
      splitFromId: null,
      createdAt: CREATED_AT,
      items: [],
    };
    this.orders.push(order);
    if (input.clientId) {
      this.world.clientIds.set(order.id, input.clientId);
    }
    return Promise.resolve(structuredClone(order));
  }

  apply(organizationId: string, id: string, change: OrderChange): Promise<OrderRecord | null> {
    return this.applyAll(organizationId, [{ id, change }]).then((saved) => saved?.[0] ?? null);
  }

  /** All or nothing, like the DB transaction: state is restored if any write fails. */
  applyAll(organizationId: string, writes: OrderWrite[]): Promise<OrderRecord[] | null> {
    const before = structuredClone(this.orders);
    try {
      const saved: OrderRecord[] = [];
      for (const write of writes) {
        const order = this.write(organizationId, write);
        if (!order) {
          return Promise.resolve(this.restore(before));
        }
        saved.push(order);
      }
      return Promise.resolve(structuredClone(saved));
    } catch (error) {
      this.restore(before);
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  async split(input: SplitBill): Promise<{ order: OrderRecord; split: OrderRecord } | null> {
    const before = structuredClone(this.orders);
    const order = this.write(input.organizationId, input.source);
    if (!order) {
      return this.restore(before);
    }
    const { createItems, adoptItems, ...fields } = input.bill;
    const created = await this.create({
      ...input,
      channel: fields.channel,
      tableId: null,
      guestCount: null,
      note: null,
      clientId: null,
    });
    const split = this.orders.find((o) => o.id === created.id);
    if (!split) {
      throw new Error('Split vanished');
    }
    Object.assign(split, fields);
    split.items = this.nextItems(split, {
      createItems,
      adoptItems,
      updateItems: [],
      deleteItemIds: [],
    });
    const source = this.orders.find((o) => o.id === order.id);
    return structuredClone({ order: source ?? order, split });
  }

  splitsOf(organizationId: string, orderId: string): Promise<OrderRecord[]> {
    const rows = this.orders.filter(
      (o) =>
        o.organizationId === organizationId && o.splitFromId === orderId && isOrderOpen(o.status),
    );
    return Promise.resolve(structuredClone(rows));
  }

  private write(organizationId: string, { id, change }: OrderWrite): OrderRecord | null {
    const order = this.orders.find((o) => o.id === id && o.organizationId === organizationId);
    if (order?.version !== change.expectedVersion) {
      return null;
    }
    const { cancelReason: _cancelReason, ...fields } = change.order;
    const moving = fields.tableId !== undefined && fields.tableId !== order.tableId;
    if (moving && fields.tableId !== null && (fields.splitFromId ?? order.splitFromId) === null) {
      const busy = this.orders.find(
        (o) =>
          o.id !== id &&
          o.tableId === fields.tableId &&
          o.splitFromId === null &&
          isOrderOpen(o.status),
      );
      if (busy) {
        throw new TableBusyError(busy.id);
      }
    }
    Object.assign(order, fields, { version: order.version + 1 });
    order.items = this.nextItems(order, change);
    return order;
  }

  /** The order's lines after the change; adopted lines leave their old order. */
  private nextItems(
    order: OrderRecord,
    change: Omit<OrderChange, 'expectedVersion' | 'order'>,
  ): OrderItem[] {
    const items = order.items
      .filter((item) => !change.deleteItemIds.includes(item.id))
      .map((item) => {
        const patch = change.updateItems.find((p) => p.id === item.id);
        return patch ? { ...item, ...patch } : item;
      });
    for (const { sort: _sort, ...item } of change.createItems) {
      items.push({ ...item, id: this.world.nextId() });
    }
    for (const adopted of change.adoptItems ?? []) {
      const from = this.orders.find((o) => o.id === adopted.fromOrderId);
      const item = from?.items.find((i) => i.id === adopted.id);
      if (!from || !item) {
        throw new Error('Adopted line not found');
      }
      from.items = from.items.filter((i) => i.id !== adopted.id);
      items.push({ ...item, batch: adopted.batch });
    }
    return items;
  }

  private restore(before: OrderRecord[]): null {
    this.orders.splice(0, this.orders.length, ...before);
    return null;
  }
}
