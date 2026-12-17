import { z } from 'zod';

import { pageSchema } from './pagination';
import {
  ORDER_CHANNELS,
  ORDER_ITEM_STATUSES,
  ORDER_STATUSES,
  type OrderItemStatus,
} from './pos-orders';

export const STATION_NAME_MAX_LENGTH = 60;
export const STATION_CATEGORIES_MAX = 200;
/** Ready lines stay on the kitchen screen this long, so a wrong tap can be undone (K04). */
export const KITCHEN_RECENT_MINUTES = 30;
/** The queue answers at most this many tickets, oldest first. */
export const KITCHEN_TICKETS_MAX = 200;

const id = z.string().uuid();

/**
 * Kitchen moves of one line, and the permission each needs. Undo is a move back.
 * `served` is the waiter's (order.send); the others are the kitchen's (kitchen.update).
 */
export const KITCHEN_ITEM_TRANSITIONS = {
  sent: ['preparing', 'ready'],
  preparing: ['ready', 'sent'],
  ready: ['served', 'preparing'],
} as const satisfies Partial<Record<OrderItemStatus, readonly OrderItemStatus[]>>;

export function canMoveKitchenItem(from: OrderItemStatus, to: OrderItemStatus): boolean {
  const moves: Partial<Record<OrderItemStatus, readonly OrderItemStatus[]>> =
    KITCHEN_ITEM_TRANSITIONS;
  return (moves[from] ?? []).includes(to);
}

/** A kitchen station of a branch (kitchen, bar, packing). Categories route lines to it. */
export const createStationSchema = z
  .object({
    name: z.string().trim().min(1).max(STATION_NAME_MAX_LENGTH),
    sort: z.number().int().default(0),
    /** Lines whose category routes nowhere go to the branch's default station. One per branch. */
    isDefault: z.boolean().default(false),
    categoryIds: z
      .array(id)
      .max(STATION_CATEGORIES_MAX)
      .refine((ids) => new Set(ids).size === ids.length, { message: 'Duplicate category' })
      .default([]),
  })
  .strict();

export const updateStationSchema = z
  .object({
    name: z.string().trim().min(1).max(STATION_NAME_MAX_LENGTH),
    sort: z.number().int(),
    isDefault: z.boolean(),
    isActive: z.boolean(),
    categoryIds: z
      .array(id)
      .max(STATION_CATEGORIES_MAX)
      .refine((ids) => new Set(ids).size === ids.length, { message: 'Duplicate category' }),
  })
  .partial()
  .strict();

export const stationSchema = z.object({
  id,
  branchId: id,
  name: z.string(),
  sort: z.number().int(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  /** A category routes to its nearest ancestor's station when it has none of its own. */
  categoryIds: z.array(id),
});
export const stationPageSchema = pageSchema(stationSchema);

export const kitchenQueueQuerySchema = z
  .object({ branchId: id, stationId: id.optional() })
  .strict();

export const kitchenItemSchema = z.object({
  id,
  name: z.string(),
  quantity: z.number().int(),
  modifiers: z.array(z.object({ name: z.string() })),
  note: z.string().nullable(),
  status: z.enum(ORDER_ITEM_STATUSES),
  stationId: id.nullable(),
  sentAt: z.string().datetime(),
  readyAt: z.string().datetime().nullable(),
});

/** One send batch of one order, as the kitchen sees it (only lines of the asked station). */
export const kitchenTicketSchema = z.object({
  orderId: id,
  orderCode: z.string(),
  channel: z.enum(ORDER_CHANNELS),
  tableId: id.nullable(),
  tableCode: z.string().nullable(),
  orderNote: z.string().nullable(),
  batch: z.number().int(),
  sentAt: z.string().datetime(),
  items: z.array(kitchenItemSchema),
});

/** Active lines (sent, preparing) and lines ready in the last `KITCHEN_RECENT_MINUTES`. */
export const kitchenQueueSchema = z.object({ tickets: z.array(kitchenTicketSchema) });

/** Compare-and-set: refused with 409 CONFLICT when the line is no longer in `from`. */
export const moveKitchenItemSchema = z
  .object({ from: z.enum(ORDER_ITEM_STATUSES), to: z.enum(ORDER_ITEM_STATUSES) })
  .strict();

export const movedKitchenItemSchema = z.object({
  orderId: id,
  orderVersion: z.number().int(),
  orderStatus: z.enum(ORDER_STATUSES),
  item: kitchenItemSchema,
});

/**
 * Server-sent event on `GET /realtime/branches/:branchId`: something changed, refetch it.
 * Events carry ids only; data is always read again through the normal, permission-checked API.
 */
export const realtimeEventSchema = z.object({
  type: z.literal('order.changed'),
  branchId: id,
  orderId: id,
});

export type CreateStation = z.infer<typeof createStationSchema>;
export type UpdateStation = z.infer<typeof updateStationSchema>;
export type Station = z.infer<typeof stationSchema>;
export type KitchenQueueQuery = z.infer<typeof kitchenQueueQuerySchema>;
export type KitchenItem = z.infer<typeof kitchenItemSchema>;
export type KitchenTicket = z.infer<typeof kitchenTicketSchema>;
export type KitchenQueue = z.infer<typeof kitchenQueueSchema>;
export type MoveKitchenItem = z.infer<typeof moveKitchenItemSchema>;
export type MovedKitchenItem = z.infer<typeof movedKitchenItemSchema>;
export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;
