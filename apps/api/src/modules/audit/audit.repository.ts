import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';

import { type AuditRow, type AuditStore } from './audit.types';

@Injectable()
export class AuditRepository implements AuditStore {
  constructor(private readonly prisma: PrismaService) {}

  async insert(row: AuditRow): Promise<void> {
    await this.prisma.auditLog.create({ data: row });
  }
}
