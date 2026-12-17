import { z } from 'zod';

import { ORDER_ITEM_QUANTITY_MAX, ORDER_ITEMS_MAX, orderSchema } from './pos-orders';

const id = z.string().uuid();
const version = z.number().int().min(0);

/** Move an open order to another free table of the same branch. */
export const transferOrderSchema = z.object({ version, tableId: id }).strict();

/**
 * Merge `sourceOrderId` into this order: its lines move here (sent lines keep their send batch,
 * renumbered after this order's batches) and it closes as `merged`. Both versions are checked.
 */
export const mergeOrderSchema = z
  .object({ version, sourceOrderId: id, sourceVersion: version })
  .strict();

export const splitOrderLineSchema = z
  .object({
    itemId: id,
    /** How many of the line move. Less than the line's quantity splits the line in two. */
    quantity: z.number().int().min(1).max(ORDER_ITEM_QUANTITY_MAX),
  })
  .strict();

/**
 * Move some lines (or part of a line) into a new bill at the same table, to pay separately.
 * At least one line must stay. Answers both orders (`splitResultSchema`).
 */
export const splitOrderSchema = z
  .object({
    version,
    items: z
      .array(splitOrderLineSchema)
      .min(1)
      .max(ORDER_ITEMS_MAX)
      .refine((lines) => new Set(lines.map((line) => line.itemId)).size === lines.length, {
        message: 'Each line can be listed once',
      }),
  })
  .strict();

/** The order after the split, and the new bill. */
export const splitResultSchema = z.object({ order: orderSchema, split: orderSchema });

export type TransferOrder = z.infer<typeof transferOrderSchema>;
export type MergeOrder = z.infer<typeof mergeOrderSchema>;
export type SplitOrderLine = z.infer<typeof splitOrderLineSchema>;
export type SplitOrder = z.infer<typeof splitOrderSchema>;
export type SplitResult = z.infer<typeof splitResultSchema>;
