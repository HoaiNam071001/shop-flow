import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';

import { RealtimeBranches } from './realtime.types';

@Injectable()
export class RealtimeBranchesRepository extends RealtimeBranches {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async exists(organizationId: string, branchId: string): Promise<boolean> {
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, organizationId, isActive: true },
      select: { id: true },
    });
    return branch !== null;
  }
}
