import { z } from 'zod';

import { moneySchema, nonNegativeMoneySchema } from './money';
import { cursorQuerySchema, pageSchema } from './pagination';

export const ORDER_ITEM_QUANTITY_MAX = 999;
export const ORDER_ITEMS_MAX = 200;
export const ORDER_NOTE_MAX_LENGTH = 200;
export const ORDER_GUESTS_MAX = 200;
export const ORDER_ITEM_MODIFIERS_MAX = 50;

export const ORDER_CHANNELS = ['dine_in', 'takeaway'] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];

/**
 * docs/04-data-model.md §4. `paid` and `refunded` arrive with payments (week 5).
 * `merged`: the order's lines moved into another order (`mergedIntoId`); it is closed.
 */
export const ORDER_STATUSES = [
  'draft',
  'confirmed',
  'in_progress',
  'ready',
  'served',
  'paid',
  'cancelled',
  'refunded',
  'merged',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Allowed status changes. Anything not listed is refused with 409. */
export const ORDER_STATUS_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  draft: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['ready'],
  ready: ['served'],
  served: ['paid'],
  paid: ['refunded'],
  cancelled: [],
  refunded: [],
  merged: [],
};

/** An order still being worked on. A table has at most one open order besides split bills. */
export const OPEN_ORDER_STATUSES = [
  'draft',
  'confirmed',
  'in_progress',
  'ready',
  'served',
] as const satisfies readonly OrderStatus[];

/** Items can be added (as a new batch) while the order is open and not yet paid. */
export function isOrderOpen(status: OrderStatus): boolean {
  return OPEN_ORDER_STATUSES.some((open) => open === status);
}

/**
 * `pending`: not sent yet, editable. `sent`: queued at its kitchen station. `preparing`, `ready`:
 * set by the kitchen. `served`: brought to the guest. Kitchen moves: `KITCHEN_ITEM_TRANSITIONS`.
 */
export const ORDER_ITEM_STATUSES = [
  'pending',
  'sent',
  'preparing',
  'ready',
  'served',
  'voided',
] as const;
export type OrderItemStatus = (typeof ORDER_ITEM_STATUSES)[number];

const id = z.string().uuid();
const note = z.string().trim().max(ORDER_NOTE_MAX_LENGTH);
/** Optimistic locking: the order version the client saw. A stale version answers 409. */
const version = z.number().int().min(0);

export const createOrderSchema = z
  .object({
    branchId: id,
    channel: z.enum(ORDER_CHANNELS),
    tableId: id.nullable().default(null),
    guestCount: z.number().int().min(1).max(ORDER_GUESTS_MAX).nullable().default(null),
    note: note.nullable().default(null),
    /** Set by the client so a retried create is accepted once (offline queue, double tap). */
    clientId: id.optional(),
  })
  .strict()
  .superRefine((order, ctx) => {
    if (order.channel === 'dine_in' && order.tableId === null) {
      ctx.addIssue({ code: 'custom', path: ['tableId'], message: 'A dine-in order needs a table' });
    }
    if (order.channel === 'takeaway' && order.tableId !== null) {
      ctx.addIssue({ code: 'custom', path: ['tableId'], message: 'A takeaway order has no table' });
    }
  });

export const updateOrderSchema = z
  .object({
    version,
    guestCount: z.number().int().min(1).max(ORDER_GUESTS_MAX).nullable().optional(),
    note: note.nullable().optional(),
  })
  .strict();

export const addOrderItemSchema = z
  .object({
    version,
    variantId: id,
    quantity: z.number().int().min(1).max(ORDER_ITEM_QUANTITY_MAX),
    modifierIds: z.array(id).max(ORDER_ITEM_MODIFIERS_MAX).default([]),
    note: note.nullable().default(null),
  })
  .strict();

export const updateOrderItemSchema = z
  .object({
    version,
    quantity: z.number().int().min(1).max(ORDER_ITEM_QUANTITY_MAX).optional(),
    note: note.nullable().optional(),
  })
  .strict();

/** `DELETE /orders/:id/items/:itemId?version=3`. */
export const removeOrderItemQuerySchema = z
  .object({ version: z.coerce.number().pipe(version) })
  .strict();

export const sendOrderSchema = z.object({ version }).strict();

export const changeOrderStatusSchema = z
  .object({ version, status: z.enum(ORDER_STATUSES) })
  .strict();

export const cancelOrderSchema = z
  .object({ version, reason: z.string().trim().min(1).max(ORDER_NOTE_MAX_LENGTH) })
  .strict();

export const orderItemModifierSchema = z.object({
  modifierId: id,
  name: z.string(),
  priceDelta: nonNegativeMoneySchema,
});

/** A line as sold: name, prices and tax rate are snapshots taken when the line was added. */
export const orderItemSchema = z.object({
  id,
  variantId: id,
  sku: z.string(),
  name: z.string(),
  quantity: z.number().int(),
  /** Variant price after price books, without modifiers. */
  unitPrice: moneySchema,
  modifiers: z.array(orderItemModifierSchema),
  /** (unitPrice + modifiers) × quantity. */
  lineTotal: moneySchema,
  taxRateBps: z.number().int(),
  taxAmount: moneySchema,
  note: z.string().nullable(),
  status: z.enum(ORDER_ITEM_STATUSES),
  /** Kitchen station chosen when the line was sent; null while pending or when nothing routes. */
  stationId: id.nullable(),
  sentAt: z.string().datetime().nullable(),
  readyAt: z.string().datetime().nullable(),
  /** Send batch number (1, 2...) once sent to the kitchen; null while pending. */
  batch: z.number().int().nullable(),
});

export const orderSchema = z.object({
  id,
  branchId: id,
  /** Branch prefix + business day + daily number: `HN01-20261216-0042`. */
  code: z.string(),
  channel: z.enum(ORDER_CHANNELS),
  status: z.enum(ORDER_STATUSES),
  tableId: id.nullable(),
  guestCount: z.number().int().nullable(),
  note: z.string().nullable(),
  /** Snapshot of the branch setting when the order was created. */
  pricesIncludeTax: z.boolean(),
  subtotal: moneySchema,
  taxTotal: moneySchema,
  total: moneySchema,
  version: z.number().int(),
  /** Set once the order was merged into another one (status `merged`). */
  mergedIntoId: id.nullable(),
  /** A bill split off `splitFromId`, sitting at the same table. */
  splitFromId: id.nullable(),
  createdAt: z.string().datetime(),
  items: z.array(orderItemSchema),
});

export const orderListQuerySchema = cursorQuerySchema.extend({
  cursor: id.optional(),
  branchId: id,
  status: z.enum(ORDER_STATUSES).optional(),
  tableId: id.optional(),
});

export const orderPageSchema = pageSchema(orderSchema);

export type CreateOrder = z.infer<typeof createOrderSchema>;
export type UpdateOrder = z.infer<typeof updateOrderSchema>;
export type AddOrderItem = z.infer<typeof addOrderItemSchema>;
export type UpdateOrderItem = z.infer<typeof updateOrderItemSchema>;
export type ChangeOrderStatus = z.infer<typeof changeOrderStatusSchema>;
export type CancelOrder = z.infer<typeof cancelOrderSchema>;
export type OrderItemModifier = z.infer<typeof orderItemModifierSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
