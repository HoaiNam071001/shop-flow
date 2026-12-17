import { Injectable } from '@nestjs/common';
import {
  ORDER_ITEMS_MAX,
  PERMISSIONS,
  isOrderOpen,
  validateModifierSelection,
  type AddOrderItem,
  type Order,
  type OrderItem,
  type UpdateOrderItem,
} from '@shopflow/contracts';

import { type AuthContext } from '@/modules/auth';
import { SellableLookup, type SellableItem } from '@/modules/catalog';

import { OrderAccess } from './order-access';
import { conflict, invalid, notFound } from './order-errors';
import { orderTotals, patchOf, priceLine } from './order-lines';
import { toOrder } from './orders.mapper';
import { type NewOrderItem, type OrderRecord } from './orders.types';

/** Lines of an order. Only pending lines (not sent to the kitchen yet) can change. */
@Injectable()
export class OrderItemsService {
  constructor(
    private readonly access: OrderAccess,
    private readonly catalog: SellableLookup,
  ) {}

  async add(auth: AuthContext, id: string, input: AddOrderItem): Promise<Order> {
    const order = await this.access.loadAt(auth, id, input.version, PERMISSIONS.ORDER_CREATE);
    if (!isOrderOpen(order.status)) {
      throw conflict('The order is closed');
    }
    if (order.items.length >= ORDER_ITEMS_MAX) {
      throw conflict('The order has too many lines');
    }
    const sellable = await this.catalog.find(auth.organizationId, order.branchId, input.variantId);
    if (!sellable) {
      throw notFound('Variant');
    }
    const problem = validateModifierSelection(sellable.modifierGroups, input.modifierIds);
    if (problem) {
      throw invalid('The modifier choice is not allowed', [{ path: 'modifierIds', ...problem }]);
    }
    const item = newItem(sellable, input, order, order.items.length);
    const saved = await this.access.commit(auth, order, {
      expectedVersion: order.version,
      order: orderTotals([...order.items, item], order.pricesIncludeTax),
      createItems: [item],
      updateItems: [],
      deleteItemIds: [],
    });
    return toOrder(saved);
  }

  async update(
    auth: AuthContext,
    id: string,
    itemId: string,
    input: UpdateOrderItem,
  ): Promise<Order> {
    const order = await this.access.loadAt(auth, id, input.version, PERMISSIONS.ORDER_EDIT);
    const item = pendingItem(order, itemId);
    const changed: OrderItem = {
      ...item,
      quantity: input.quantity ?? item.quantity,
      note: input.note === undefined ? item.note : input.note,
    };
    const priced = { ...changed, ...priceLine(changed, order.pricesIncludeTax) };
    const items = order.items.map((line) => (line.id === itemId ? priced : line));
    const saved = await this.access.commit(auth, order, {
      expectedVersion: order.version,
      order: orderTotals(items, order.pricesIncludeTax),
      createItems: [],
      updateItems: [patchOf(priced)],
      deleteItemIds: [],
    });
    return toOrder(saved);
  }

  async remove(auth: AuthContext, id: string, itemId: string, version: number): Promise<Order> {
    const order = await this.access.loadAt(auth, id, version, PERMISSIONS.ORDER_EDIT);
    pendingItem(order, itemId);
    const items = order.items.filter((line) => line.id !== itemId);
    const saved = await this.access.commit(auth, order, {
      expectedVersion: order.version,
      order: orderTotals(items, order.pricesIncludeTax),
      createItems: [],
      updateItems: [],
      deleteItemIds: [itemId],
    });
    return toOrder(saved);
  }
}

function pendingItem(order: OrderRecord, itemId: string): OrderItem {
  const item = order.items.find((line) => line.id === itemId);
  if (!item) {
    throw notFound('Order item');
  }
  if (item.status !== 'pending' || !isOrderOpen(order.status)) {
    throw conflict('Only lines not sent to the kitchen can change; ask for a void instead');
  }
  return item;
}

/** Snapshots name, price, tax rate and modifiers as they are now. */
function newItem(
  sellable: SellableItem,
  input: AddOrderItem,
  order: OrderRecord,
  sort: number,
): NewOrderItem {
  const choices = new Map(
    sellable.modifierGroups.flatMap((group) =>
      group.modifiers.map((modifier) => [modifier.id, modifier]),
    ),
  );
  const modifiers = input.modifierIds.flatMap((modifierId) => {
    const modifier = choices.get(modifierId);
    return modifier ? [{ modifierId, name: modifier.name, priceDelta: modifier.priceDelta }] : [];
  });
  const line = {
    variantId: sellable.variantId,
    sku: sellable.sku,
    name: sellable.name,
    quantity: input.quantity,
    unitPrice: sellable.unitPrice,
    taxRateBps: sellable.taxRateBps,
    modifiers,
    note: input.note,
    status: 'pending' as const,
    batch: null,
    stationId: null,
    sentAt: null,
    readyAt: null,
  };
  return { ...line, ...priceLine(line, order.pricesIncludeTax), sort };
}
