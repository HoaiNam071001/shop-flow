import { z } from 'zod';

import { floorCellsSchema } from './floor-cells';
import { cursorQuerySchema, pageSchema } from './pagination';

export const TABLE_CODE_MAX_LENGTH = 20;
export const TABLE_ZONE_MAX_LENGTH = 60;
export const TABLE_SEATS_MAX = 100;

const id = z.string().uuid();
const code = z.string().trim().min(1).max(TABLE_CODE_MAX_LENGTH);
const zone = z.string().trim().min(1).max(TABLE_ZONE_MAX_LENGTH);
const seats = z.number().int().min(1).max(TABLE_SEATS_MAX);

/** A table of one branch. `code` is unique in the branch (`B01`, `T2-05`). */
export const createTableSchema = z
  .object({
    code,
    zone: zone.nullable().default(null),
    seats: seats.nullable().default(null),
    sort: z.number().int().default(0),
  })
  .strict();

export const updateTableSchema = z
  .object({
    code,
    zone: zone.nullable(),
    seats: seats.nullable(),
    sort: z.number().int(),
    isActive: z.boolean(),
  })
  .partial()
  .strict();

export const tableSchema = z.object({
  id,
  branchId: id,
  code: z.string(),
  zone: z.string().nullable(),
  zoneId: id.nullable().optional(),
  cells: floorCellsSchema.nullable().optional(),
  seats: z.number().int().nullable(),
  sort: z.number().int(),
  isActive: z.boolean(),
  /** The table's main open order (draft..served), if any: a table has at most one. */
  openOrderId: id.nullable(),
  /** Every open order at the table: the main one first, then bills split off it. */
  openOrderIds: z.array(id),
});

export const tableListQuerySchema = cursorQuerySchema.extend({ cursor: id.optional() });
export const tablePageSchema = pageSchema(tableSchema);

export type CreateTable = z.infer<typeof createTableSchema>;
export type UpdateTable = z.infer<typeof updateTableSchema>;
export type PosTable = z.infer<typeof tableSchema>;
export type TableListQuery = z.infer<typeof tableListQuerySchema>;
