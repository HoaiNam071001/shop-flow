import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  isOrderOpen,
  isOrderStatusEnabled,
  orderTransitions,
  type CancelOrder,
  type ChangeOrderStatus,
  type Order,
  type OrderFlow,
  type OrderStatus,
  type PermissionKey,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS, AuditService, type AuditAction } from '@/modules/audit';
import { hasPermission, type AuthContext } from '@/modules/auth';

import { OrderAccess } from './order-access';
import { conflict, notFound, stepDisabled } from './order-errors';
import { orderTotals, sendChange } from './order-lines';
import { toOrder } from './orders.mapper';
import { OrderStore, type OrderRecord } from './orders.types';

/**
 * Statuses this endpoint may set, with the permission each needs. `confirmed` comes from sending,
 * `cancelled` from cancelling, `paid`/`refunded` from payments (week 5): none of them is here.
 */
const STATUS_PERMISSIONS: Partial<Record<OrderStatus, PermissionKey>> = {
  in_progress: PERMISSIONS.KITCHEN_UPDATE,
  ready: PERMISSIONS.KITCHEN_UPDATE,
  served: PERMISSIONS.ORDER_SEND,
};
const STATUS_CHANGE_PERMISSIONS = Object.values(STATUS_PERMISSIONS);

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
    private readonly store: OrderStore,
  ) {}

  /** Sends every pending line as the next batch. A draft becomes confirmed. */
  async send(auth: AuthContext, id: string, version: number): Promise<Order> {
    const order = await this.access.loadAt(auth, id, version, PERMISSIONS.ORDER_SEND);
    if (!isOrderOpen(order.status)) {
      throw conflict('The order is closed');
    }
    const change = sendChange(order);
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
    // A caller with status access in this branch can learn that a step is disabled.
    const order = await this.access.load(auth, id, ...STATUS_CHANGE_PERMISSIONS);
    const flow = await this.branchFlow(order);
    if (!isOrderStatusEnabled(flow, input.status)) {
      throw stepDisabled();
    }
    if (!hasPermission(auth, permission, order.branchId)) {
      throw notFound('Order');
    }
    this.access.assertVersion(order, input.version);
    this.assertTransition(flow, order, input.status);
    const saved = await this.access.commit(auth, order, {
      expectedVersion: order.version,
      order: { ...orderTotals(order.items, order.pricesIncludeTax), status: input.status },
      createItems: [],
      updateItems: [],
      deleteItemIds: [],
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
    this.assertTransition(await this.branchFlow(order), order, 'cancelled');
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

  private async branchFlow(order: OrderRecord): Promise<OrderFlow> {
    const branch = await this.store.branch(order.organizationId, order.branchId);
    if (!branch) {
      throw notFound('Branch');
    }
    return branch.orderFlow;
  }

  private assertTransition(flow: OrderFlow, order: OrderRecord, to: OrderStatus): void {
    if (!orderTransitions(flow)[order.status].includes(to)) {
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
