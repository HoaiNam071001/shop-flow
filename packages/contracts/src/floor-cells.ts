import { z } from 'zod';

export const FLOOR_GRID_MIN = 1;
export const FLOOR_GRID_MAX = 60;
export const FLOOR_DEFAULT_WIDTH = 17;
export const FLOOR_DEFAULT_HEIGHT = 11;
export const FLOOR_DEFAULT_SEATS = 2;
export const FLOOR_GRID_CAPACITY = FLOOR_GRID_MAX * FLOOR_GRID_MAX;

export const floorDimensionSchema = z.number().int().min(FLOOR_GRID_MIN).max(FLOOR_GRID_MAX);
const coordinate = z
  .number()
  .int()
  .min(0)
  .max(FLOOR_GRID_MAX - 1);
export const floorCellSchema = z.tuple([coordinate, coordinate]);
export const floorCellsSchema = z.array(floorCellSchema).min(1).max(FLOOR_GRID_CAPACITY);
export const floorLayoutSchema = z.object({ cells: floorCellsSchema }).strict();
export type FloorCell = z.infer<typeof floorCellSchema>;
