import { floorZoneRenameSchema } from '@shopflow/contracts';

import { updateZone } from './floor-changes';
import { conflict, type FloorZone } from './floor-geometry';
import { emptyZone } from './hydrate-floor';

export type ZoneAction = 'add' | 'rename' | 'size';
export type ZoneSettings = Pick<FloorZone, 'name' | 'width' | 'height'>;
type Result =
  { zones: FloorZone[]; index: number } | { error: 'floor.cutoff' | 'floor.differentName' };

export function changeZone(
  action: ZoneAction,
  values: ZoneSettings,
  zones: FloorZone[],
  index: number,
): Result {
  const zone = zones[index];
  if (action === 'size' && zone) {
    const updated = { ...zone, width: values.width, height: values.height };
    if ([...zone.tables, ...zone.decor].some((item) => conflict(updated, item.cells, item))) {
      return { error: 'floor.cutoff' };
    }
    return { zones: updateZone(zones, index, updated), index };
  }
  const name = floorZoneRenameSchema.safeParse({ name: values.name });
  if (
    !name.success ||
    zones.some(
      (item, i) =>
        (action === 'add' || i !== index) &&
        item.name.toLowerCase() === name.data.name.toLowerCase(),
    )
  ) {
    return { error: 'floor.differentName' };
  }
  if (action === 'rename' && zone) {
    return { zones: updateZone(zones, index, { ...zone, name: name.data.name }), index };
  }
  return {
    zones: [...zones, { ...emptyZone(name.data.name, zone), key: crypto.randomUUID() }],
    index: zones.length,
  };
}
