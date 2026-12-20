import { Injectable } from '@nestjs/common';
import { type TableQr } from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { TableQrStore } from './table-qr.types';

@Injectable()
export class TableQrRepository extends TableQrStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async isEnabled(organizationId: string, branchId: string): Promise<boolean | null> {
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, organizationId },
      select: { qrOrderingEnabled: true },
    });
    return branch ? branch.qrOrderingEnabled : null;
  }

  async setEnabled(organizationId: string, branchId: string, enabled: boolean): Promise<void> {
    await this.prisma.branch.updateMany({
      where: { id: branchId, organizationId },
      data: { qrOrderingEnabled: enabled },
    });
  }

  async list(
    organizationId: string,
    branchId: string,
    page: { after?: string; take: number },
  ): Promise<TableQr[]> {
    const rows = await this.prisma.posTable.findMany({
      where: { organizationId, branchId, isActive: true, id: { gt: page.after } },
      select: { id: true, code: true, zone: true, qrToken: true },
      orderBy: { id: 'asc' },
      take: page.take,
    });
    return rows.map(({ qrToken, ...row }) => ({ ...row, token: qrToken }));
  }

  async issue(
    organizationId: string,
    branchId: string,
    id: string,
    token: string,
  ): Promise<{ hadToken: boolean } | null> {
    return this.prisma.$transaction(async (tx) => {
      const where = { id, organizationId, branchId, isActive: true };
      const row = await tx.posTable.findFirst({ where, select: { qrToken: true } });
      if (!row) {
        return null;
      }
      await orConflict(
        tx.posTable.updateMany({ where, data: { qrToken: token } }),
        'The table QR token already exists',
      );
      return { hadToken: row.qrToken !== null };
    });
  }
}
