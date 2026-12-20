import type { PosTable, Prisma } from '@prisma/client';
import { floorDecorListSchema, floorLayoutSchema, type FloorPlanView } from '@shopflow/contracts';

import { branchWhere, type FloorBranch } from './floor-branch';
import { notFound } from './order-errors';

type ViewZone = FloorPlanView['zones'][number];

export function tableCells(
  layout: PosTable['layout'],
): FloorPlanView['unassigned'][number]['cells'] {
  return layout === null ? null : floorLayoutSchema.parse(layout).cells;
}

export async function readFloor(
  tx: Prisma.TransactionClient,
  scope: FloorBranch,
): Promise<FloorPlanView> {
  const branch = await tx.branch.findUnique({
    where: branchWhere(scope),
    select: { floorPlanVersion: true },
  });
  if (!branch) {
    throw notFound('Branch');
  }
  const zones = await tx.floorZone.findMany({
    where: scope,
    orderBy: [{ sort: 'asc' }, { id: 'asc' }],
  });
  const rows = await tx.posTable.findMany({
    where: { ...scope, isActive: true },
    orderBy: [{ sort: 'asc' }, { code: 'asc' }],
  });
  const mapped: ViewZone[] = zones.map(({ id, name, width, height, decor }) => ({
    id,
    name,
    width,
    height,
    decor: floorDecorListSchema.parse(decor),
    tables: [],
  }));
  const byId = new Map(mapped.map((zone) => [zone.id, zone]));
  const unassigned: FloorPlanView['unassigned'] = [];
  for (const row of rows) {
    const tables = byId.get(row.zoneId ?? undefined)?.tables ?? unassigned;
    tables.push({ id: row.id, code: row.code, seats: row.seats, cells: tableCells(row.layout) });
  }
  return { version: branch.floorPlanVersion, zones: mapped, unassigned };
}

export async function ensureFloorZone(
  tx: Prisma.TransactionClient,
  scope: FloorBranch,
  name: string,
): Promise<{ id: string; name: string }> {
  const select = { id: true, name: true };
  const zones = await tx.floorZone.findMany({
    where: scope,
    select: { ...select, sort: true },
    orderBy: { sort: 'desc' },
  });
  const existing = zones.find((zone) => zone.name.toLowerCase() === name.toLowerCase());
  return (
    existing ??
    tx.floorZone.create({
      data: { ...scope, name, sort: (zones[0]?.sort ?? -1) + 1 },
      select,
    })
  );
}
