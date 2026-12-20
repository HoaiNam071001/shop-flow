import { FLOOR_GRID_MAX, type FloorCell, type FloorPlan } from '@shopflow/contracts';

type PlanZone = FloorPlan['zones'][number];
export type FloorZone = Omit<PlanZone, 'tables'> & { key?: string; tables: FloorTable[] };
export type FloorTable = PlanZone['tables'][number] & { key?: string };
export type Box = { x: number; y: number; w: number; h: number };
type Footprint = { cells: FloorCell[] };
export type Collision = 'floor.outside' | 'floor.occupied';

export function rect({ x, y, w, h }: Box): FloorCell[] {
  return Array.from({ length: w * h }, (_, i) => [x + (i % w), y + Math.floor(i / w)]);
}

export function bounds(cells: FloorCell[]): Box {
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
}

export function rotate(cells: FloorCell[]): FloorCell[] {
  const { x, y, h } = bounds(cells);
  return cells.map(([col, row]) => [x + h - 1 - (row - y), y + col - x]);
}

export function cellKey(cell: FloorCell): string {
  return cell.join(',');
}

export function inGrid(zone: Pick<FloorZone, 'width' | 'height'>, [x, y]: FloorCell): boolean {
  return x >= 0 && y >= 0 && x < zone.width && y < zone.height;
}

export function conflict(
  zone: FloorZone,
  cells: FloorCell[],
  ignore?: Footprint,
): Collision | undefined {
  if (cells.some((cell) => !inGrid(zone, cell))) {
    return 'floor.outside';
  }
  const used = new Set(
    [...zone.tables, ...zone.decor]
      .filter((item) => item !== ignore)
      .flatMap((item) => item.cells.map(cellKey)),
  );
  return cells.some((cell) => used.has(cellKey(cell))) ? 'floor.occupied' : undefined;
}

export function dragRect(start: FloorCell, end: FloorCell): FloorCell[] {
  const { x, y, w, h } = bounds([start, end]);
  const limit = FLOOR_GRID_MAX + 1;
  return rect({ x, y, w: Math.min(w, limit), h: Math.min(h, limit) });
}

export function unionCells(cells: FloorCell[]): FloorCell[] {
  return [...new Map(cells.map((cell) => [cellKey(cell), cell])).values()];
}
