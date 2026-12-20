import { z } from 'zod';

import { FLOOR_GRID_CAPACITY, floorCellsSchema, floorDimensionSchema } from './floor-cells';
import { TABLE_CODE_MAX_LENGTH, TABLE_ZONE_MAX_LENGTH } from './pos-tables';

export const FLOOR_ZONE_NAME_MAX = TABLE_ZONE_MAX_LENGTH;
export const FLOOR_TABLE_CODE_MAX = 12;
export const FLOOR_ZONES_MAX = 100;
export const FLOOR_TABLES_MAX = 500;
export const FLOOR_PLAN_CELLS_MAX = 60_000;
export const FLOOR_PLAN_CONFLICTS = {
  stale: 'stale',
  openOrder: 'open_order',
  codeTaken: 'code_taken',
} as const;

const POSTGRES_INT_MAX = 2_147_483_647;
const id = z.string().uuid();
const version = z.number().int().nonnegative().max(POSTGRES_INT_MAX);
export const floorZoneNameSchema = z.string().trim().min(1).max(FLOOR_ZONE_NAME_MAX);
export const floorZoneSizeSchema = z
  .object({ width: floorDimensionSchema, height: floorDimensionSchema })
  .strict();
export const floorZoneRenameSchema = z.object({ name: floorZoneNameSchema }).strict();

export const floorTableFieldsSchema = z
  .object({
    code: z.string().trim().min(1).toUpperCase().max(FLOOR_TABLE_CODE_MAX),
    seats: z.number().int().min(1).max(POSTGRES_INT_MAX),
  })
  .strict();

export const floorTableFormSchema = floorTableFieldsSchema
  .extend({ zone: z.string().min(1) })
  .strict();
export type FloorTableFormFields = z.infer<typeof floorTableFormSchema>;

export const floorTableSchema = floorTableFieldsSchema
  .extend({ id: id.optional(), zoneId: id.optional(), cells: floorCellsSchema })
  .strict();

const decorKinds = ['wall', 'door', 'bar'] as const;
export const floorDecorSchema = z
  .object({ kind: z.enum(decorKinds), cells: floorCellsSchema })
  .strict();
export const floorDecorListSchema = z.array(floorDecorSchema).max(FLOOR_GRID_CAPACITY);

const zoneShape = {
  id: id.optional(),
  name: floorZoneNameSchema,
  ...floorZoneSizeSchema.shape,
  decor: floorDecorListSchema,
};

export const floorZoneSchema = z
  .object({ ...zoneShape, tables: z.array(floorTableSchema).max(FLOOR_TABLES_MAX) })
  .strict();

type PlanZone = z.infer<typeof floorZoneSchema>;

function repeated(seen: Set<string>, value: string): boolean {
  const exists = seen.has(value);
  seen.add(value);
  return exists;
}

function issue(ctx: z.RefinementCtx, path: (string | number)[], message: string): void {
  ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
}

function checkFootprint(
  zone: PlanZone,
  footprint: PlanZone['tables'][number] | PlanZone['decor'][number],
  occupied: Set<string>,
): string | undefined {
  for (const [x, y] of footprint.cells) {
    if (x >= zone.width || y >= zone.height) {
      return 'Cell is outside the zone';
    }
    if (repeated(occupied, [x, y].join())) {
      return 'Cell is already occupied';
    }
  }
  return undefined;
}

function checkZone(zone: PlanZone, ctx: z.RefinementCtx, index: number): void {
  const occupied = new Set<string>();
  const groups = { tables: zone.tables, decor: zone.decor };
  for (const [group, entries] of Object.entries(groups)) {
    entries.forEach((entry, entryIndex) => {
      const message = checkFootprint(zone, entry, occupied);
      if (message) {
        issue(ctx, ['zones', index, group, entryIndex, 'cells'], message);
      }
    });
  }
}

function checkTables(zones: PlanZone[], ctx: z.RefinementCtx): void {
  const codes = new Set<string>();
  const ids = new Set<string>();
  zones.forEach((zone, index) => {
    zone.tables.forEach((table, tableIndex) => {
      const path = ['zones', index, 'tables', tableIndex];
      if (repeated(codes, table.code)) {
        issue(ctx, [...path, 'code'], 'Duplicate table code');
      }
      if (table.id && repeated(ids, table.id)) {
        issue(ctx, [...path, 'id'], 'Duplicate table id');
      }
      if (table.zoneId !== undefined && table.zoneId !== zone.id) {
        issue(ctx, [...path, 'zoneId'], 'Table zone does not match its containing zone');
      }
    });
  });
}

export const floorPlanSchema = z
  .object({ version, zones: z.array(floorZoneSchema).max(FLOOR_ZONES_MAX) })
  .strict()
  .superRefine(({ zones }, ctx) => {
    const names = new Set<string>();
    const ids = new Set<string>();
    const tables = zones.flatMap((zone) => zone.tables);
    const cellCount = zones
      .flatMap((zone) => [...zone.tables, ...zone.decor])
      .reduce((count, item) => count + item.cells.length, 0);
    if (tables.length > FLOOR_TABLES_MAX || cellCount > FLOOR_PLAN_CELLS_MAX) {
      issue(ctx, ['zones'], 'Floor plan exceeds its capacity');
    }
    zones.forEach((zone, index) => {
      if (repeated(names, zone.name.toLowerCase())) {
        issue(ctx, ['zones', index, 'name'], 'Duplicate zone name');
      }
      if (zone.id && repeated(ids, zone.id)) {
        issue(ctx, ['zones', index, 'id'], 'Duplicate zone id');
      }
      checkZone(zone, ctx, index);
    });
    checkTables(zones, ctx);
  });

const viewTableSchema = z
  .object({
    id,
    code: z.string().min(1).max(TABLE_CODE_MAX_LENGTH),
    seats: z.number().int().nullable(),
    cells: floorCellsSchema.nullable(),
  })
  .strict();

export const floorPlanViewSchema = z
  .object({
    version,
    zones: z.array(z.object({ ...zoneShape, tables: z.array(viewTableSchema) }).strict()),
    unassigned: z.array(viewTableSchema),
  })
  .strict();

export const savedFloorPlanSchema = floorPlanViewSchema
  .extend({ archivedTableIds: z.array(id) })
  .strict();

export type SavedFloorPlan = z.infer<typeof savedFloorPlanSchema>;
export type FloorPlan = z.infer<typeof floorPlanSchema>;
export type FloorPlanView = z.infer<typeof floorPlanViewSchema>;
export type FloorTableFields = z.infer<typeof floorTableFieldsSchema>;
export type FloorDecor = z.infer<typeof floorDecorSchema>;
