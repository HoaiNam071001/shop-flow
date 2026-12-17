import { Injectable } from '@nestjs/common';
import { type Prisma } from '@prisma/client';
import {
  OPEN_ORDER_STATUSES,
  type CreateTable,
  type PosTable,
  type UpdateTable,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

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
    seats: row.seats,
    sort: row.sort,
    isActive: row.isActive,
    openOrderId: row.orders.find((order) => order.splitFromId === null)?.id ?? null,
    openOrderIds: row.orders.map((order) => order.id),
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
    const row = await orConflict(
      this.prisma.posTable.create({
        data: { ...input, organizationId, branchId },
        include: TABLE_INCLUDE,
      }),
      DUPLICATE_CODE,
    );
    return toTable(row);
  }

  async update(
    organizationId: string,
    branchId: string,
    id: string,
    input: UpdateTable,
  ): Promise<PosTable | null> {
    const found = await this.prisma.posTable.count({ where: { id, organizationId, branchId } });
    if (found === 0) {
      return null;
    }
    const row = await orConflict(
      this.prisma.posTable.update({ where: { id }, data: input, include: TABLE_INCLUDE }),
      DUPLICATE_CODE,
    );
    return toTable(row);
  }
}
