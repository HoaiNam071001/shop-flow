import { HttpStatus, Injectable } from '@nestjs/common';
import { type Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreateStation,
  type Station,
  type UpdateStation,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { StationStore } from './stations.types';

const CONFLICT_MESSAGE = 'A branch has one default station, and a category routes to one station';
const STATION_INCLUDE = {
  categories: { select: { categoryId: true } },
} satisfies Prisma.KitchenStationInclude;
type StationRow = Prisma.KitchenStationGetPayload<{ include: typeof STATION_INCLUDE }>;
type Tx = Prisma.TransactionClient;

function toStation({
  categories,
  organizationId: _org,
  createdAt: _c,
  updatedAt: _u,
  ...row
}: StationRow): Station {
  return { ...row, categoryIds: categories.map((c) => c.categoryId) };
}

@Injectable()
export class StationsRepository extends StationStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async branchExists(organizationId: string, branchId: string): Promise<boolean> {
    return (await this.prisma.branch.count({ where: { id: branchId, organizationId } })) > 0;
  }

  async list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<Station[]> {
    const rows = await this.prisma.kitchenStation.findMany({
      where: {
        organizationId,
        branchId,
        ...(page.after === undefined ? {} : { id: { gt: page.after } }),
      },
      include: STATION_INCLUDE,
      orderBy: { id: 'asc' },
      take: page.take,
    });
    return rows.map(toStation);
  }

  async create(organizationId: string, branchId: string, input: CreateStation): Promise<Station> {
    const { categoryIds, ...fields } = input;
    const row = await orConflict(
      this.prisma.$transaction(async (tx) => {
        await assertCategories(tx, organizationId, categoryIds);
        return tx.kitchenStation.create({
          data: {
            ...fields,
            organizationId,
            branchId,
            categories: { create: categoryIds.map((categoryId) => ({ categoryId, branchId })) },
          },
          include: STATION_INCLUDE,
        });
      }),
      CONFLICT_MESSAGE,
    );
    return toStation(row);
  }

  async update(
    organizationId: string,
    branchId: string,
    id: string,
    input: UpdateStation,
  ): Promise<Station | null> {
    const { categoryIds, ...fields } = input;
    const row = await orConflict(
      this.prisma.$transaction(async (tx) => {
        const found = await tx.kitchenStation.count({ where: { id, organizationId, branchId } });
        if (found === 0) {
          return null;
        }
        if (categoryIds !== undefined) {
          await assertCategories(tx, organizationId, categoryIds);
          await tx.stationCategory.deleteMany({ where: { stationId: id } });
          await tx.stationCategory.createMany({
            data: categoryIds.map((categoryId) => ({ stationId: id, categoryId, branchId })),
          });
        }
        return tx.kitchenStation.update({ where: { id }, data: fields, include: STATION_INCLUDE });
      }),
      CONFLICT_MESSAGE,
    );
    return row ? toStation(row) : null;
  }
}

async function assertCategories(
  tx: Tx,
  organizationId: string,
  ids: readonly string[],
): Promise<void> {
  const count = await tx.category.count({ where: { organizationId, id: { in: [...ids] } } });
  if (count !== ids.length) {
    throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Unknown category', {
      status: HttpStatus.BAD_REQUEST,
      details: [{ path: 'categoryIds' }],
    });
  }
}
