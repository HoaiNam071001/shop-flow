import { Injectable } from '@nestjs/common';
import { type Branch } from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import { BranchStore, type BranchFilter } from './branches.types';

const BRANCH_SELECT = {
  id: true,
  code: true,
  name: true,
  address: true,
  timezone: true,
  pricesIncludeTax: true,
} as const;

@Injectable()
export class BranchesRepository extends BranchStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /** Active branches ordered by code. */
  list(filter: BranchFilter): Promise<Branch[]> {
    return this.prisma.branch.findMany({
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
  }
}
