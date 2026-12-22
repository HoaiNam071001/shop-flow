import { Injectable } from '@nestjs/common';
import { type PaymentSetup } from '@shopflow/contracts';

import { AuditService } from '@/modules/audit';
import { type BranchScope } from '@/modules/auth';
import { PrismaService } from '@/prisma/prisma.service';

import { lockOrganization, readSetup } from './payment-rows';
import { type PaymentWrite } from './payment-write';

export type PaymentStep = (write: PaymentWrite, before: PaymentSetup) => Promise<void>;

const EVERY_BRANCH: BranchScope = { kind: 'all' };

@Injectable()
export class PaymentSetupRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  get(organizationId: string, scope: BranchScope): Promise<PaymentSetup> {
    return readSetup(this.prisma, organizationId, scope);
  }

  /**
   * Runs one write with the organization locked and answers the setup afterwards. Only
   * organization-wide managers write, so they see every branch.
   */
  write(organizationId: string, actorId: string, step: PaymentStep): Promise<PaymentSetup> {
    return this.prisma.$transaction(async (tx) => {
      await lockOrganization(tx, organizationId);
      const before = await readSetup(tx, organizationId, EVERY_BRANCH);
      await step({ tx, organizationId, actorId, audit: this.audit }, before);
      return readSetup(tx, organizationId, EVERY_BRANCH);
    });
  }
}
