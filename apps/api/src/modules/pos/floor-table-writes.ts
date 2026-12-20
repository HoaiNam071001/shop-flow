import { Prisma, type PosTable } from '@prisma/client';
import { FLOOR_PLAN_CONFLICTS, isOrderOpen, type FloorPlan } from '@shopflow/contracts';

import { type FloorBranch } from './floor-branch';
import { conflict, notFound } from './order-errors';

type Tx = Prisma.TransactionClient;

export function validateFloorTables(rows: PosTable[], input: FloorPlan): void {
  const owned = new Set(rows.map((row) => row.id));
  for (const table of input.zones.flatMap((zone) => zone.tables)) {
    if (table.id && !owned.has(table.id)) {
      throw notFound('Table');
    }
  }
}

export async function removeFloorTables(
  tx: Tx,
  scope: FloorBranch,
  removed: PosTable[],
): Promise<string[]> {
  const ids = removed.map(({ id }) => id);
  if (ids.length === 0) {
    return [];
  }
  // An order assignment takes a share lock on its destination before writing.
  await tx.$queryRaw`
    SELECT id FROM "tables"
    WHERE branch_id = ${scope.branchId}::uuid AND organization_id = ${scope.organizationId}::uuid
      AND id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
    ORDER BY id FOR UPDATE`;
  const orders = await tx.order.groupBy({
    where: { ...scope, tableId: { in: ids } },
    by: ['tableId', 'status'],
  });
  const opened = new Set(
    orders.filter((order) => isOrderOpen(order.status)).map((order) => order.tableId),
  );
  const codes = removed.filter(({ id }) => opened.has(id)).map(({ code }) => code);
  if (codes.length > 0) {
    throw conflict('Tables with open orders cannot be removed', {
      reason: FLOOR_PLAN_CONFLICTS.openOrder,
      codes,
    });
  }
  const history = new Set(orders.map(({ tableId }) => tableId));
  const archived = ids.filter((id) => history.has(id));
  await tx.posTable.updateMany({
    where: { ...scope, id: { in: archived } },
    data: { isActive: false, layout: Prisma.DbNull },
  });
  await tx.posTable.deleteMany({
    where: { ...scope, id: { in: ids.filter((id) => !history.has(id)) } },
  });
  return archived;
}

export async function stageFloorCodes(
  tx: Tx,
  scope: FloorBranch,
  rows: PosTable[],
  input: FloorPlan,
): Promise<void> {
  const tableById = new Map(rows.map((row) => [row.id, row]));
  for (const { id, code } of input.zones.flatMap((zone) => zone.tables)) {
    if (id && tableById.get(id)?.code !== code) {
      // UUID strings are longer than any code accepted by either table API.
      await tx.posTable.update({ where: { id, ...scope }, data: { code: id } });
    }
  }
}

export async function writeFloorTables(
  tx: Tx,
  scope: FloorBranch,
  zone: FloorPlan['zones'][number],
  zoneId: string,
): Promise<void> {
  for (const [sort, table] of zone.tables.entries()) {
    const data = {
      ...scope,
      code: table.code,
      seats: table.seats,
      sort,
      zone: zone.name,
      zoneId,
      isActive: true,
      layout: { cells: table.cells },
    };
    if (table.id) {
      await tx.posTable.update({ where: { id: table.id, ...scope }, data });
    } else {
      await tx.posTable.create({ data });
    }
  }
}
