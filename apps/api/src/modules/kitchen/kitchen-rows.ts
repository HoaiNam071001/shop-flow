import type { Prisma, PrismaClient } from '@prisma/client';
import {
  paperWidthSchema,
  stationColorSchema,
  type KitchenSetup,
  type Printer,
  type Station,
} from '@shopflow/contracts';

import { notFound } from './kitchen-errors';

export type KitchenBranch = { organizationId: string; branchId: string };
type Db = Prisma.TransactionClient | PrismaClient;

const STATION_ORDER = [
  { sort: 'asc' },
  { id: 'asc' },
] satisfies Prisma.KitchenStationOrderByWithRelationInput[];

/**
 * Serializes every kitchen setup write of a branch on the branch row, so limits, the default
 * station and route moves are decided on a stable view. Throws 404 for a branch outside the scope.
 */
export async function lockBranch(
  tx: Prisma.TransactionClient,
  scope: KitchenBranch,
): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM branches
    WHERE id = ${scope.branchId}::uuid AND organization_id = ${scope.organizationId}::uuid
    FOR UPDATE`;
  if (rows.length === 0) {
    throw notFound('Branch');
  }
}

type StationRow = Prisma.KitchenStationGetPayload<{ include: { routes: true } }>;
type PrinterRow = Prisma.PrinterGetPayload<object>;

function toStation(row: StationRow): Station {
  return {
    id: row.id,
    name: row.name,
    color: stationColorSchema.parse(row.color),
    printerId: row.printerId,
    productTypeIds: row.routes.flatMap(({ productTypeId }) =>
      productTypeId ? [productTypeId] : [],
    ),
    categoryIds: row.routes.flatMap(({ categoryId }) => (categoryId ? [categoryId] : [])),
    autoPrint: row.autoPrint,
    showOnScreen: row.showOnScreen,
    isActive: row.isActive,
    sort: row.sort,
  };
}

function toPrinter(row: PrinterRow): Printer {
  const { id, name, connection, host, port, copies } = row;
  return {
    id,
    name,
    connection,
    host,
    port,
    paperWidth: paperWidthSchema.parse(row.paperWidth),
    copies,
  };
}

export async function readSetup(db: Db, scope: KitchenBranch): Promise<KitchenSetup> {
  const [stations, printers] = await Promise.all([
    db.kitchenStation.findMany({
      where: scope,
      orderBy: STATION_ORDER,
      include: { routes: { orderBy: { id: 'asc' } } },
    }),
    db.printer.findMany({ where: scope, orderBy: { id: 'asc' } }),
  ]);
  return {
    stations: stations.map(toStation),
    printers: printers.map(toPrinter),
    defaultStationId: stations.find((station) => station.isDefault)?.id ?? null,
  };
}
