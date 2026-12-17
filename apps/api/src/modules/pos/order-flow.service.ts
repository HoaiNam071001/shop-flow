import { Injectable } from '@nestjs/common';
import {
  ORDER_STATUS_TRANSITIONS,
  PERMISSIONS,
  isOrderOpen,
  type CancelOrder,
  type ChangeOrderStatus,
  type Order,
  type OrderStatus,
  type PermissionKey,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS, AuditService, type AuditAction } from '@/modules/audit';
import { type AuthContext } from '@/modules/auth';
import { StationRouter } from '@/modules/kitchen';

import { kitchenChange, linesForOrderStatus, sendChange } from './kitchen-status';
import { OrderAccess } from './order-access';
import { conflict } from './order-errors';
import { orderTotals } from './order-lines';
import { toOrder } from './orders.mapper';
import { type OrderRecord } from './orders.types';

/**
 * Statuses this endpoint may set, with the permission each needs. `confirmed` comes from sending,
 * `cancelled` from cancelling, `paid`/`refunded` from payments (week 5): none of them is here.
 */
const STATUS_PERMISSIONS: Partial<Record<OrderStatus, PermissionKey>> = {
  in_progress: PERMISSIONS.KITCHEN_UPDATE,
  ready: PERMISSIONS.KITCHEN_UPDATE,
  served: PERMISSIONS.ORDER_SEND,
};

/** Who may cancel from which status: a draft is the cashier's to drop, a sent order needs a void. */
const CANCEL_PERMISSIONS: Partial<Record<OrderStatus, PermissionKey>> = {
  draft: PERMISSIONS.ORDER_EDIT,
  confirmed: PERMISSIONS.ORDER_VOID,
};

@Injectable()
export class OrderFlowService {
  constructor(
    private readonly access: OrderAccess,
    private readonly audit: AuditService,
    private readonly router: StationRouter,
  ) {}

  /** Sends every pending line as the next batch. A draft becomes confirmed. */
  async send(auth: AuthContext, id: string, version: number): Promise<Order> {
    const order = await this.access.loadAt(auth, id, version, PERMISSIONS.ORDER_SEND);
    if (!isOrderOpen(order.status)) {
      throw conflict('The order is closed');
    }
    const pending = order.items.filter((item) => item.status === 'pending');
    const stations = await this.router.route(
      auth.organizationId,
      order.branchId,
      pending.map((item) => item.variantId),
    );
    const change = sendChange(order, stations, new Date().toISOString());
    if (!change) {
      throw conflict('There is nothing to send');
    }
    const saved = await this.access.commit(auth, order, change);
    await this.record(auth, AUDIT_ACTIONS.ORDER_SENT, {
      before: order,
      after: saved,
      extra: { batch: saved.lastBatch },
    });
    return toOrder(saved);
  }

  async changeStatus(auth: AuthContext, id: string, input: ChangeOrderStatus): Promise<Order> {
    const permission = STATUS_PERMISSIONS[input.status];
    if (!permission) {
      throw conflict(`An order cannot be set to "${input.status}" this way`);
    }
    const order = await this.access.loadAt(auth, id, input.version, permission);
    this.assertTransition(order, input.status);
    const lines = linesForOrderStatus(order, input.status, new Date().toISOString());
    const change = kitchenChange(order, lines);
    const saved = await this.access.commit(auth, order, {
      ...change,
      order: { ...change.order, status: input.status },
    });
    await this.record(auth, AUDIT_ACTIONS.ORDER_STATUS_CHANGED, { before: order, after: saved });
    return toOrder(saved);
  }

  async cancel(auth: AuthContext, id: string, input: CancelOrder): Promise<Order> {
    const peek = await this.access.load(auth, id, PERMISSIONS.ORDER_CREATE);
    const permission = CANCEL_PERMISSIONS[peek.status];
    if (!permission) {
      throw conflict(`A ${peek.status} order cannot be cancelled`);
    }
    const order = await this.access.loadAt(auth, id, input.version, permission);
    this.assertTransition(order, 'cancelled');
    const saved = await this.access.commit(auth, order, {
      expectedVersion: order.version,
      order: {
        ...orderTotals(order.items, order.pricesIncludeTax),
        status: 'cancelled',
        cancelReason: input.reason,
      },
      createItems: [],
      updateItems: [],
      deleteItemIds: [],
    });
    await this.record(auth, AUDIT_ACTIONS.ORDER_CANCELLED, {
      before: order,
      after: saved,
      extra: { reason: input.reason },
    });
    return toOrder(saved);
  }

  private assertTransition(order: OrderRecord, to: OrderStatus): void {
    if (!ORDER_STATUS_TRANSITIONS[order.status].includes(to)) {
      throw conflict(`An order cannot go from "${order.status}" to "${to}"`);
    }
  }

  private record(
    auth: AuthContext,
    action: AuditAction,
    {
      before,
      after,
      extra = {},
    }: { before: OrderRecord; after: OrderRecord; extra?: Record<string, unknown> },
  ): Promise<void> {
    return this.audit.record({
      organizationId: auth.organizationId,
      branchId: after.branchId,
      actorId: auth.userId,
      action,
      resourceType: 'order',
      resourceId: after.id,
      before: { status: before.status, version: before.version },
      after: { status: after.status, version: after.version, ...extra },
    });
  }
}
