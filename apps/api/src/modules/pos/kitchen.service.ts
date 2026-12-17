import { Injectable } from '@nestjs/common';
import {
  KITCHEN_RECENT_MINUTES,
  KITCHEN_TICKETS_MAX,
  PERMISSIONS,
  canMoveKitchenItem,
  type KitchenQueue,
  type KitchenQueueQuery,
  type MoveKitchenItem,
  type MovedKitchenItem,
  type PermissionKey,
} from '@shopflow/contracts';

import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { kitchenChange, withKitchenStatus } from './kitchen-status';
import { OrderAccess } from './order-access';
import { conflict, notFound } from './order-errors';
import { OrderStore, type OrderRecord } from './orders.types';

const MINUTE_MS = 60_000;
/** A line move retries this often when another line of the same order was written meanwhile. */
const MOVE_ATTEMPTS = 3;

/** Serving is the waiter's move; every other one is the kitchen's. */
function permissionFor(to: MoveKitchenItem['to']): PermissionKey {
  return to === 'served' ? PERMISSIONS.ORDER_SEND : PERMISSIONS.KITCHEN_UPDATE;
}

@Injectable()
export class KitchenService {
  constructor(
    private readonly store: OrderStore,
    private readonly access: OrderAccess,
  ) {}

  async queue(auth: AuthContext, query: KitchenQueueQuery): Promise<KitchenQueue> {
    this.access.assertBranch(auth, query.branchId, PERMISSIONS.KITCHEN_VIEW);
    const tickets = await this.store.kitchenQueue(auth.organizationId, {
      branchId: query.branchId,
      stationId: query.stationId,
      readySince: new Date(Date.now() - KITCHEN_RECENT_MINUTES * MINUTE_MS),
      maxTickets: KITCHEN_TICKETS_MAX,
    });
    return { tickets };
  }

  /**
   * Compare-and-set on one line: refused with 409 when the line is no longer in `from`. Lines of
   * one order are moved by several stations at once, so a version race is retried, not returned.
   */
  async move(auth: AuthContext, itemId: string, input: MoveKitchenItem): Promise<MovedKitchenItem> {
    if (!canMoveKitchenItem(input.from, input.to)) {
      throw conflict(`A line cannot go from "${input.from}" to "${input.to}"`);
    }
    const scope = branchScopeFor(auth, permissionFor(input.to));
    for (let attempt = 1; attempt <= MOVE_ATTEMPTS; attempt += 1) {
      const order = await this.store.findByItem(auth.organizationId, itemId);
      const item = order?.items.find((line) => line.id === itemId);
      if (!order || !item || !isBranchInScope(scope, order.branchId)) {
        throw notFound('Line');
      }
      if (item.status !== input.from) {
        throw conflict('The line was moved by someone else', { status: item.status });
      }
      const moved = withKitchenStatus(item, input.to, new Date().toISOString());
      const saved = await this.store.apply(
        auth.organizationId,
        order.id,
        kitchenChange(order, [moved]),
      );
      if (saved) {
        this.access.publish(saved);
        return toMoved(saved, itemId);
      }
    }
    throw conflict('The order is busy, try again');
  }
}

function toMoved(order: OrderRecord, itemId: string): MovedKitchenItem {
  const line = order.items.find((l) => l.id === itemId);
  if (!line?.sentAt) {
    throw new Error('A moved line must exist and have been sent');
  }
  const { id, name, quantity, note, status, stationId, readyAt, modifiers } = line;
  return {
    orderId: order.id,
    orderVersion: order.version,
    orderStatus: order.status,
    item: {
      id,
      name,
      quantity,
      note,
      status,
      stationId,
      readyAt,
      sentAt: line.sentAt,
      modifiers: modifiers.map((modifier) => ({ name: modifier.name })),
    },
  };
}
