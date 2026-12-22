import {
  KITCHEN_SETUP_CONFLICTS,
  STATIONS_PER_BRANCH_MAX,
  type KitchenSetup,
  type StationInput,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { AUDIT_ACTIONS } from '@/modules/audit';

import { notFound, setupConflict } from './kitchen-errors';
import { type KitchenWrite, recordChange } from './kitchen-write';
import { checkStationTargets, replaceRoutes } from './station-targets';

const RESOURCE = 'kitchen_station';
const NAME_TAKEN = 'A station with this name already exists in the branch';

function stationOf(before: KitchenSetup, id: string): KitchenSetup['stations'][number] {
  const station = before.stations.find((item) => item.id === id);
  if (!station) {
    throw notFound('Station');
  }
  return station;
}

function checkName(before: KitchenSetup, name: string, id?: string): void {
  const key = name.toLocaleLowerCase('vi');
  if (before.stations.some((item) => item.id !== id && item.name.toLocaleLowerCase('vi') === key)) {
    throw setupConflict(NAME_TAKEN, KITCHEN_SETUP_CONFLICTS.nameTaken);
  }
}

function fields(input: StationInput) {
  const { name, color, printerId, autoPrint, showOnScreen } = input;
  return { name, color, printerId, autoPrint, showOnScreen };
}

/** A new station goes last. The branch's first station becomes its default. */
export async function createStation(
  write: KitchenWrite,
  before: KitchenSetup,
  input: StationInput,
): Promise<void> {
  if (before.stations.length >= STATIONS_PER_BRANCH_MAX) {
    throw setupConflict('The branch has too many stations', KITCHEN_SETUP_CONFLICTS.limit);
  }
  checkName(before, input.name);
  const { tx, scope } = write;
  await checkStationTargets(tx, scope, input);
  const sort = (before.stations.at(-1)?.sort ?? -1) + 1;
  const created = await orConflict(
    tx.kitchenStation.create({
      data: { ...scope, ...fields(input), sort, isDefault: before.defaultStationId === null },
      select: { id: true },
    }),
    NAME_TAKEN,
  );
  await replaceRoutes(tx, scope, created.id, input);
  await recordChange(write, {
    action: AUDIT_ACTIONS.KITCHEN_STATION_CREATED,
    resourceType: RESOURCE,
    resourceId: created.id,
    after: input,
  });
}

export async function updateStation(
  write: KitchenWrite,
  before: KitchenSetup,
  id: string,
  input: StationInput,
): Promise<void> {
  const previous = stationOf(before, id);
  checkName(before, input.name, id);
  const { tx, scope } = write;
  await checkStationTargets(tx, scope, input);
  await orConflict(
    tx.kitchenStation.update({
      where: { id, ...scope },
      data: fields(input),
      select: { id: true },
    }),
    NAME_TAKEN,
  );
  await replaceRoutes(tx, scope, id, input);
  await recordChange(write, {
    action: AUDIT_ACTIONS.KITCHEN_STATION_UPDATED,
    resourceType: RESOURCE,
    resourceId: id,
    before: previous,
    after: input,
  });
}

/** Stopping keeps the station's routes; its items fall through to the next rule until it is back. */
export async function setStationActive(
  write: KitchenWrite,
  before: KitchenSetup,
  id: string,
  isActive: boolean,
): Promise<void> {
  const previous = stationOf(before, id);
  if (!isActive && id === before.defaultStationId) {
    throw setupConflict(
      'The default station cannot be stopped. Choose another default first.',
      KITCHEN_SETUP_CONFLICTS.defaultStation,
    );
  }
  const { tx, scope } = write;
  await tx.kitchenStation.update({ where: { id, ...scope }, data: { isActive } });
  await recordChange(write, {
    action: AUDIT_ACTIONS.KITCHEN_STATION_UPDATED,
    resourceType: RESOURCE,
    resourceId: id,
    before: { isActive: previous.isActive },
    after: { isActive },
  });
}

/** `ids` lists every station of the branch, in the new order. */
export async function arrangeStations(
  write: KitchenWrite,
  before: KitchenSetup,
  ids: readonly string[],
): Promise<void> {
  const known = new Set(before.stations.map(({ id }) => id));
  if (ids.length !== known.size || ids.some((id) => !known.has(id))) {
    throw setupConflict(
      'The station list changed. Reload it before reordering.',
      KITCHEN_SETUP_CONFLICTS.orderMismatch,
    );
  }
  const { tx, scope } = write;
  for (const [sort, id] of ids.entries()) {
    await tx.kitchenStation.update({ where: { id, ...scope }, data: { sort } });
  }
  await recordChange(write, {
    action: AUDIT_ACTIONS.KITCHEN_STATIONS_ARRANGED,
    resourceType: RESOURCE,
    resourceId: scope.branchId,
    before: { ids: before.stations.map(({ id }) => id) },
    after: { ids },
  });
}

/** The default station takes items no rule matches, so it must be active. */
export async function setDefaultStation(
  write: KitchenWrite,
  before: KitchenSetup,
  stationId: string,
): Promise<void> {
  const station = stationOf(before, stationId);
  if (!station.isActive) {
    throw setupConflict(
      'A stopped station cannot be the default',
      KITCHEN_SETUP_CONFLICTS.defaultStation,
    );
  }
  const { tx, scope } = write;
  await tx.kitchenStation.updateMany({
    where: { ...scope, isDefault: true, id: { not: stationId } },
    data: { isDefault: false },
  });
  await tx.kitchenStation.update({ where: { id: stationId, ...scope }, data: { isDefault: true } });
  await recordChange(write, {
    action: AUDIT_ACTIONS.KITCHEN_STATIONS_ARRANGED,
    resourceType: RESOURCE,
    resourceId: stationId,
    before: { defaultStationId: before.defaultStationId },
    after: { defaultStationId: stationId },
  });
}
