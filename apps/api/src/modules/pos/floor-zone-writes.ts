import { randomUUID } from 'node:crypto';

import type { Prisma } from '@prisma/client';
import { type FloorPlan, type FloorPlanView } from '@shopflow/contracts';

import { type FloorBranch } from './floor-branch';
import { notFound } from './order-errors';

type Tx = Prisma.TransactionClient;

export async function stageFloorZones(
  tx: Tx,
  scope: FloorBranch,
  before: FloorPlanView,
  plan: FloorPlan,
): Promise<string[]> {
  const names = new Map(before.zones.map((zone) => [zone.id, zone.name]));
  const incoming = new Map(plan.zones.map((zone) => [zone.id, zone.name]));
  for (const id of incoming.keys()) {
    if (id && !names.has(id)) {
      throw notFound('Floor zone');
    }
  }
  const removed: string[] = [];
  for (const [id, name] of names) {
    if (!id || incoming.get(id) === name) {
      continue;
    }
    if (!incoming.has(id)) {
      removed.push(id);
    }
    // The transaction stages old names to allow swaps and replacing a removed zone by name.
    await tx.floorZone.update({ where: { id, ...scope }, data: { name: randomUUID() } });
  }
  return removed;
}

export async function writeFloorZone(
  tx: Tx,
  scope: FloorBranch,
  zone: FloorPlan['zones'][number],
  sort: number,
): Promise<string> {
  const { id, name, width, height, decor } = zone;
  const data = { ...scope, name, width, height, decor, sort };
  const select = { id: true };
  if (!id) {
    return (await tx.floorZone.create({ data, select })).id;
  }
  await tx.floorZone.update({ where: { id, ...scope }, data, select });
  await tx.posTable.updateMany({
    where: { ...scope, zoneId: id, isActive: false },
    data: { zone: name },
  });
  return id;
}

export async function removeFloorZones(tx: Tx, scope: FloorBranch, ids: string[]): Promise<void> {
  await tx.posTable.updateMany({
    where: { ...scope, zoneId: { in: ids }, isActive: false },
    data: { zoneId: null },
  });
  await tx.floorZone.deleteMany({ where: { ...scope, id: { in: ids } } });
}
