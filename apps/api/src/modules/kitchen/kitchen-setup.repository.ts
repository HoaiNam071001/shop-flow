import { Injectable } from '@nestjs/common';
import { type KitchenSetup } from '@shopflow/contracts';

import { AuditService } from '@/modules/audit';
import { PrismaService } from '@/prisma/prisma.service';

import { lockBranch, readSetup, type KitchenBranch } from './kitchen-rows';
import { type KitchenWrite } from './kitchen-write';

export type KitchenStep = (write: KitchenWrite, before: KitchenSetup) => Promise<void>;

@Injectable()
export class KitchenSetupRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  get(scope: KitchenBranch): Promise<KitchenSetup> {
    return readSetup(this.prisma, scope);
  }

  /** Runs one write with the branch locked and answers the setup as it is afterwards. */
  write(scope: KitchenBranch, actorId: string, step: KitchenStep): Promise<KitchenSetup> {
    return this.prisma.$transaction(async (tx) => {
      await lockBranch(tx, scope);
      const before = await readSetup(tx, scope);
      await step({ tx, scope, actorId, audit: this.audit }, before);
      return readSetup(tx, scope);
    });
  }
}
