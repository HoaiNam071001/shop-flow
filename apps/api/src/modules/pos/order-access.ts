import { Injectable } from '@nestjs/common';
import { type PermissionKey } from '@shopflow/contracts';

import { branchScopeFor, hasPermission, isBranchInScope, type AuthContext } from '@/modules/auth';

import { notFound, staleVersion } from './order-errors';
import { type OrderChange, type OrderRecord, type OrderWrite, OrderStore } from './orders.types';

/** Branch-scoped access to orders: an order outside the caller's branches is "not found". */
@Injectable()
export class OrderAccess {
  constructor(private readonly store: OrderStore) {}

  assertBranch(auth: AuthContext, branchId: string, permission: PermissionKey): void {
    if (!isBranchInScope(branchScopeFor(auth, permission), branchId)) {
      throw notFound('Branch');
    }
  }

  async load(auth: AuthContext, id: string, ...permissions: PermissionKey[]): Promise<OrderRecord> {
    const order = await this.store.find(auth.organizationId, id);
    if (
      !order ||
      !permissions.some((permission) => hasPermission(auth, permission, order.branchId))
    ) {
      throw notFound('Order');
    }
    return order;
  }

  /** Loads the order and refuses at once if the client's version is already stale. */
  async loadAt(
    auth: AuthContext,
    id: string,
    version: number,
    permission: PermissionKey,
  ): Promise<OrderRecord> {
    const order = await this.load(auth, id, permission);
    this.assertVersion(order, version);
    return order;
  }

  assertVersion(order: OrderRecord, version: number): void {
    if (order.version !== version) {
      throw staleVersion(order.version);
    }
  }

  /** Writes the change if nobody changed the order in between, else answers 409. */
  async commit(auth: AuthContext, order: OrderRecord, change: OrderChange): Promise<OrderRecord> {
    const saved = await this.store.apply(auth.organizationId, order.id, change);
    if (!saved) {
      const current = await this.store.find(auth.organizationId, order.id);
      throw staleVersion(current?.version ?? order.version);
    }
    return saved;
  }

  /** Writes several orders together; any of them changed in between → 409, nothing written. */
  async commitAll(auth: AuthContext, writes: OrderWrite[]): Promise<OrderRecord[]> {
    const saved = await this.store.applyAll(auth.organizationId, writes);
    if (!saved) {
      throw staleVersion();
    }
    return saved;
  }
}
