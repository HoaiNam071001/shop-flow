import type { FloorPlan, SavedFloorPlan } from '@shopflow/contracts';

import type { FloorTable, FloorZone } from './floor-geometry';

type Identities = {
  zones: Map<string | undefined, string | undefined>;
  tables: Map<string | undefined, string | undefined>;
  previousZones: Set<string>;
  previousTables: Set<string>;
};

export function toPlan(version: number, zones: FloorZone[]): FloorPlan {
  return {
    version,
    zones: zones.map(({ key: _zoneKey, tables, ...zone }) => ({
      ...zone,
      tables: tables.map(({ key: _tableKey, ...table }) => table),
    })),
  };
}

export function floorIdentities(sent: FloorZone[], saved: SavedFloorPlan): Identities {
  const zones = new Map<string | undefined, string | undefined>();
  const tables = new Map<string | undefined, string | undefined>();
  const savedTables = new Map(
    saved.zones.flatMap((zone) => zone.tables.map((item) => [item.code, item.id])),
  );
  const savedZones = new Map(saved.zones.map((zone) => [zone.name, zone.id]));
  for (const zone of sent) {
    zones.set(zone.key ?? zone.id, savedZones.get(zone.name));
    for (const table of zone.tables) {
      tables.set(table.key ?? table.id, savedTables.get(table.code.toUpperCase()));
    }
  }
  const previousZones = new Set(saved.zones.flatMap(({ id }) => (id ? [id] : [])));
  const previousTables = new Set([...savedTables.values(), ...saved.archivedTableIds]);
  return { zones, tables, previousZones, previousTables };
}

function reconcileItem<T extends FloorZone | FloorTable>(
  item: T,
  mapping: Identities['zones'],
  persisted: Set<string>,
): T {
  const { id } = item;
  const key = item.key ?? id;
  if (key !== undefined && mapping.has(key)) {
    return { ...item, id: mapping.get(key), key };
  }
  return id && !persisted.has(id) ? { ...item, id: undefined, key } : item;
}

export function reconcileFloor(zones: FloorZone[], ids: Identities): FloorZone[] {
  return zones.map((zone) => ({
    ...reconcileItem(zone, ids.zones, ids.previousZones),
    tables: zone.tables.map((table) => reconcileItem(table, ids.tables, ids.previousTables)),
  }));
}
