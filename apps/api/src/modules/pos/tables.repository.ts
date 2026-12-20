import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  OPEN_ORDER_STATUSES,
  type CreateTable,
  type PosTable,
  type UpdateTable,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { advanceFloorVersion } from './floor-branch';
import { ensureFloorZone, tableCells } from './floor-plan-rows';
import { TableStore } from './tables.types';

const DUPLICATE_CODE = 'A table with this code already exists in the branch';

const TABLE_INCLUDE = {
  orders: {
    where: { status: { in: [...OPEN_ORDER_STATUSES] } },
    select: { id: true, splitFromId: true },
    orderBy: [{ splitFromId: { sort: 'asc', nulls: 'first' } }, { id: 'asc' }],
  },
} satisfies Prisma.PosTableInclude;

type TableRow = Prisma.PosTableGetPayload<{ include: typeof TABLE_INCLUDE }>;

function toTable(row: TableRow): PosTable {
  return {
    id: row.id,
    branchId: row.branchId,
    code: row.code,
    zone: row.zone,
    zoneId: row.zoneId,
    cells: tableCells(row.layout),
    seats: row.seats,
    sort: row.sort,
    isActive: row.isActive,
    openOrderId: row.orders.find((order) => order.splitFromId === null)?.id ?? null,
    openOrderIds: row.orders.map((order) => order.id),
  };
}

async function legacyPatch(
  tx: Prisma.TransactionClient,
  scope: { organizationId: string; branchId: string },
  current: Pick<TableRow, 'zone' | 'zoneId' | 'isActive'>,
  input: UpdateTable,
): Promise<Prisma.PosTableUncheckedUpdateInput> {
  const name = input.zone === undefined ? current.zone : input.zone;
  const zone = name === null ? null : await ensureFloorZone(tx, scope, name);
  const changedActive = (input.isActive ?? current.isActive) !== current.isActive;
  const zoneId = zone?.id ?? null;
  const changedZone = current.zoneId !== zoneId;
  return {
    ...input,
    zone: zone ? zone.name : null,
    zoneId,
    layout: changedZone || changedActive ? Prisma.DbNull : undefined,
  };
}

@Injectable()
export class TablesRepository extends TableStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async branchExists(organizationId: string, branchId: string): Promise<boolean> {
    const count = await this.prisma.branch.count({ where: { id: branchId, organizationId } });
    return count > 0;
  }

  async list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<PosTable[]> {
    const rows = await this.prisma.posTable.findMany({
      where: {
        organizationId,
        branchId,
        ...(page.after === undefined ? {} : { id: { gt: page.after } }),
      },
      include: TABLE_INCLUDE,
      orderBy: { id: 'asc' },
      take: page.take,
    });
    return rows.map(toTable);
  }

  async create(organizationId: string, branchId: string, input: CreateTable): Promise<PosTable> {
    const scope = { organizationId, branchId };
    return orConflict(
      this.prisma.$transaction(async (tx) => {
        await advanceFloorVersion(tx, scope);
        const zone = input.zone === null ? null : await ensureFloorZone(tx, scope, input.zone);
        const row = await tx.posTable.create({
          data: { ...input, ...scope, zone: zone?.name ?? null, zoneId: zone?.id ?? null },
          include: TABLE_INCLUDE,
        });
        return toTable(row);
      }),
      DUPLICATE_CODE,
    );
  }

  async update(
    organizationId: string,
    branchId: string,
    id: string,
    input: UpdateTable,
  ): Promise<PosTable | null> {
    const scope = { organizationId, branchId };
    const where = { id, ...scope };
    if (!(await this.prisma.posTable.count({ where }))) {
      return null;
    }
    return orConflict(
      this.prisma.$transaction(async (tx) => {
        await advanceFloorVersion(tx, scope);
        const current = await tx.posTable.findUnique({ where });
        if (!current) {
          return null;
        }
        const data = await legacyPatch(tx, scope, current, input);
        const row = await tx.posTable.update({ where, data, include: TABLE_INCLUDE });
        return toTable(row);
      }),
      DUPLICATE_CODE,
    );
  }
}
