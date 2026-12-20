import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';

import { readBranchOrderFlow } from './branch-order-flow';
import { BranchStore, type BranchFilter, type BranchListItem } from './branches.types';

const BRANCH_SELECT = {
  id: true,
  code: true,
  name: true,
  address: true,
  timezone: true,
  pricesIncludeTax: true,
  orderFlow: true,
  shiftsEnabled: true,
} as const;

@Injectable()
export class BranchesRepository extends BranchStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /** Active branches ordered by code. */
  async list(filter: BranchFilter): Promise<BranchListItem[]> {
    const rows = await this.prisma.branch.findMany({
      where: {
        organizationId: filter.organizationId,
        isActive: true,
        ...(filter.branchIds === null ? {} : { id: { in: [...filter.branchIds] } }),
        ...(filter.afterCode === undefined ? {} : { code: { gt: filter.afterCode } }),
      },
      select: BRANCH_SELECT,
      orderBy: { code: 'asc' },
      take: filter.take,
    });
    return rows.map(({ orderFlow, ...row }) => ({
      ...row,
      orderFlow: readBranchOrderFlow(row.id, orderFlow),
    }));
  }
}
