import { Injectable } from '@nestjs/common';
import { type Prisma } from '@prisma/client';
import {
  OPEN_ORDER_STATUSES,
  openingHoursSchema,
  type BranchDetail,
  type CreateBranch,
  type OpeningHours,
  type UpdateBranch,
} from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import { BranchAdminStore, type BranchAdminFilter, type BranchRef } from './branch-admin.types';
import { readBranchOrderFlow } from './branch-order-flow';

const SELECT = {
  id: true,
  code: true,
  name: true,
  timezone: true,
  pricesIncludeTax: true,
  address: true,
  businessDayCutoff: true,
  openingHours: true,
  orderFlow: true,
  shiftsEnabled: true,
  isActive: true,
  orders: { select: { id: true }, take: 1 },
} satisfies Prisma.BranchSelect;

type Row = Prisma.BranchGetPayload<{ select: typeof SELECT }>;

function toDetail({ orders, openingHours, orderFlow, ...row }: Row): BranchDetail {
  const hours = openingHoursSchema.safeParse(openingHours);
  return {
    ...row,
    openingHours: hours.success ? hours.data : null,
    orderFlow: readBranchOrderFlow(row.id, orderFlow),
    codeLocked: orders.length > 0,
  };
}

/** `undefined` leaves the column alone; an empty address is stored as NULL. */
function toData(input: UpdateBranch): Prisma.BranchUpdateInput {
  const { address, openingHours, ...rest } = input;
  return {
    ...rest,
    ...(address === undefined ? {} : { address: address === '' ? null : address }),
    ...(openingHours === undefined ? {} : { openingHours: toJson(openingHours) }),
  };
}

function toJson(hours: OpeningHours): Prisma.InputJsonValue {
  return hours.map((slot) => (slot ? { opens: slot.opens, closes: slot.closes } : null));
}

function statusWhere(status: BranchAdminFilter['status']): Prisma.BranchWhereInput {
  if (status === 'all') {
    return {};
  }
  return { isActive: status === 'active' };
}

function searchWhere(q: string | undefined): Prisma.BranchWhereInput {
  if (!q) {
    return {};
  }
  const contains = { contains: q, mode: 'insensitive' as const };
  return { OR: [{ code: contains }, { name: contains }, { address: contains }] };
}

@Injectable()
export class BranchAdminRepository extends BranchAdminStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async list(filter: BranchAdminFilter): Promise<BranchDetail[]> {
    const rows = await this.prisma.branch.findMany({
      where: {
        organizationId: filter.organizationId,
        ...(filter.scope.kind === 'all' ? {} : { id: { in: [...filter.scope.branchIds] } }),
        ...(filter.afterCode === undefined ? {} : { code: { gt: filter.afterCode } }),
        ...statusWhere(filter.status),
        ...searchWhere(filter.q),
      },
      select: SELECT,
      orderBy: { code: 'asc' },
      take: filter.take,
    });
    return rows.map(toDetail);
  }

  async find(organizationId: string, id: string): Promise<BranchDetail | undefined> {
    const row = await this.prisma.branch.findFirst({
      where: { organizationId, id },
      select: SELECT,
    });
    return row ? toDetail(row) : undefined;
  }

  async findByCode(organizationId: string, code: string): Promise<BranchRef | undefined> {
    const row = await this.prisma.branch.findFirst({
      where: { organizationId, code },
      select: { id: true, code: true, name: true },
    });
    return row ?? undefined;
  }

  async create(organizationId: string, input: CreateBranch): Promise<BranchDetail> {
    const row = await this.prisma.branch.create({
      data: {
        organizationId,
        code: input.code,
        name: input.name,
        address: input.address === '' ? null : input.address,
        timezone: input.timezone,
        businessDayCutoff: input.businessDayCutoff,
        pricesIncludeTax: input.pricesIncludeTax,
        openingHours: toJson(input.openingHours),
        orderFlow: input.orderFlow,
        shiftsEnabled: input.shiftsEnabled,
      },
      select: SELECT,
    });
    return toDetail(row);
  }

  async update(organizationId: string, id: string, input: UpdateBranch): Promise<BranchDetail> {
    const row = await this.prisma.branch.update({
      where: { id, organizationId },
      data: toData(input),
      select: SELECT,
    });
    return toDetail(row);
  }

  async setActive(organizationId: string, id: string, isActive: boolean): Promise<BranchDetail> {
    const row = await this.prisma.branch.update({
      where: { id, organizationId },
      data: { isActive },
      select: SELECT,
    });
    return toDetail(row);
  }

  countOpenOrders(organizationId: string, id: string): Promise<number> {
    return this.prisma.order.count({
      where: { organizationId, branchId: id, status: { in: [...OPEN_ORDER_STATUSES] } },
    });
  }

  countActive(organizationId: string): Promise<number> {
    return this.prisma.branch.count({ where: { organizationId, isActive: true } });
  }
}
