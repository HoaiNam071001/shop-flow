import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  isOrderOpen,
  type CreateOrder,
  type Order,
  type OrderListQuery,
  type UpdateOrder,
} from '@shopflow/contracts';

import { type AuthContext } from '@/modules/auth';

import { OrderAccess } from './order-access';
import { businessDay } from './order-code';
import { conflict, notFound } from './order-errors';
import { orderTotals } from './order-lines';
import { toOrder } from './orders.mapper';
import { OrderStore, TableBusyError } from './orders.types';

export type OrderPage = { items: Order[]; nextCursor: string | null };

@Injectable()
export class OrdersService {
  constructor(
    private readonly store: OrderStore,
    private readonly access: OrderAccess,
  ) {}

  async create(auth: AuthContext, input: CreateOrder): Promise<Order> {
    this.access.assertBranch(auth, input.branchId, PERMISSIONS.ORDER_CREATE);
    const branch = await this.store.branch(auth.organizationId, input.branchId);
    if (!branch) {
      throw notFound('Branch');
    }
    if (input.clientId) {
      const existing = await this.store.findByClientId(branch.id, input.clientId);
      if (existing) {
        return toOrder(existing);
      }
    }
    if (
      input.tableId &&
      !(await this.store.tableIsUsable(auth.organizationId, branch.id, input.tableId))
    ) {
      throw notFound('Table');
    }
    try {
      const order = await this.store.create({
        organizationId: auth.organizationId,
        branch,
        day: businessDay(new Date(), branch.timezone),
        channel: input.channel,
        tableId: input.tableId,
        guestCount: input.guestCount,
        note: input.note,
        clientId: input.clientId ?? null,
        createdById: auth.userId,
      });
      this.access.publish(order);
      return toOrder(order);
    } catch (error) {
      if (error instanceof TableBusyError) {
        throw conflict(error.message, { openOrderId: error.openOrderId });
      }
      throw error;
    }
  }

  async get(auth: AuthContext, id: string): Promise<Order> {
    return toOrder(await this.access.load(auth, id, PERMISSIONS.ORDER_CREATE));
  }

  async list(auth: AuthContext, query: OrderListQuery): Promise<OrderPage> {
    this.access.assertBranch(auth, query.branchId, PERMISSIONS.ORDER_CREATE);
    const { cursor, limit, ...filter } = query;
    const rows = await this.store.list(auth.organizationId, {
      ...filter,
      after: cursor,
      take: limit + 1,
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return { items: items.map(toOrder), nextCursor: rows.length > limit && last ? last.id : null };
  }

  /** Guest count and order note: editable while the order is open. */
  async update(auth: AuthContext, id: string, input: UpdateOrder): Promise<Order> {
    const order = await this.access.loadAt(auth, id, input.version, PERMISSIONS.ORDER_EDIT);
    if (!isOrderOpen(order.status)) {
      throw conflict('The order is closed');
    }
    const saved = await this.access.commit(auth, order, {
      expectedVersion: order.version,
      order: {
        ...orderTotals(order.items, order.pricesIncludeTax),
        ...(input.guestCount === undefined ? {} : { guestCount: input.guestCount }),
        ...(input.note === undefined ? {} : { note: input.note }),
      },
      createItems: [],
      updateItems: [],
      deleteItemIds: [],
    });
    return toOrder(saved);
  }
}
