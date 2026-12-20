import {
  FLOOR_DEFAULT_HEIGHT,
  FLOOR_DEFAULT_SEATS,
  FLOOR_DEFAULT_WIDTH,
  FLOOR_GRID_MAX,
  FLOOR_ZONE_NAME_MAX,
  type FloorCell,
  type FloorPlanView,
} from '@shopflow/contracts';

import { t, tf } from '@/i18n';

import { cellKey, rect, type FloorZone } from './floor-geometry';

type ViewTable = FloorPlanView['unassigned'][number];
type ViewZone = FloorPlanView['zones'][number];

export function emptyZone(
  name: string,
  dimensions?: Pick<FloorZone, 'width' | 'height'>,
): FloorZone {
  return {
    name,
    width: dimensions?.width ?? FLOOR_DEFAULT_WIDTH,
    height: dimensions?.height ?? FLOOR_DEFAULT_HEIGHT,
    tables: [],
    decor: [],
  };
}

function firstFree(zone: FloorZone, used: Set<string>): FloorCell[] {
  return rect({ x: 0, y: 0, w: zone.width, h: zone.height }).filter(
    (cell) => !used.has(cellKey(cell)),
  );
}

function fit(zone: FloorZone, needed: number, occupied: number): FloorZone {
  if (zone.width * zone.height - occupied >= needed) {
    return zone;
  }
  const required = occupied + needed;
  const height = Math.min(FLOOR_GRID_MAX, Math.max(zone.height, Math.ceil(required / zone.width)));
  const width = Math.min(FLOOR_GRID_MAX, Math.max(zone.width, Math.ceil(required / height)));
  return { ...zone, width, height };
}

function nextName(base: string, names: Set<string>): string {
  let number = 1;
  let name = base;
  while (names.has(name.toLowerCase())) {
    number += 1;
    const suffix = tf('floor.overflowZone', { name: '', number });
    name = tf('floor.overflowZone', {
      name: base.slice(0, FLOOR_ZONE_NAME_MAX - suffix.length),
      number,
    });
  }
  names.add(name.toLowerCase());
  return name;
}

function place(zone: FloorZone, tables: ViewTable[]): { floor: FloorZone; remaining: ViewTable[] } {
  const used = new Set(
    [...zone.decor, ...tables].flatMap((item) => item.cells?.map(cellKey) ?? []),
  );
  const floor = fit(zone, tables.filter((table) => table.cells === null).length, used.size);
  const available = firstFree(floor, used);
  const placed: FloorZone['tables'] = [];
  const remaining: ViewTable[] = [];
  for (const table of tables) {
    const cell = table.cells === null ? available.shift() : undefined;
    const assigned = table.cells ?? (cell === undefined ? undefined : [cell]);
    if (assigned === undefined) {
      remaining.push(table);
      continue;
    }
    placed.push({
      id: table.id,
      code: table.code.trim().toUpperCase(),
      seats: table.seats ?? FLOOR_DEFAULT_SEATS,
      cells: assigned,
    });
  }
  return { floor: { ...floor, tables: placed }, remaining };
}

function hydrateZone({ tables, ...source }: ViewZone, names: Set<string>): FloorZone[] {
  let { floor, remaining } = place({ ...source, tables: [] }, tables);
  const result = [{ ...floor, key: floor.id ?? floor.name }];
  while (remaining.length > 0) {
    ({ floor, remaining } = place(emptyZone(nextName(source.name, names), floor), remaining));
    result.push({ ...floor, key: floor.name });
  }
  return result;
}

export function hydrateFloor(view: FloorPlanView): FloorZone[] {
  const names = new Set(view.zones.map((zone) => zone.name.toLowerCase()));
  const zones = [...view.zones];
  if (view.unassigned.length > 0) {
    const name = nextName(t('floor.legacyZone'), names);
    zones.push({ ...emptyZone(name), tables: view.unassigned });
  }
  return zones.flatMap((zone) => hydrateZone(zone, names));
}
