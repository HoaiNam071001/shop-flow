import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { PrismaService } from '@/prisma/prisma.service';

import { MigrationStore, type MigrationAttempt } from './migration-store';

const PRISMA_RAW_QUERY_FAILED = 'P2010';
const POSTGRES_UNDEFINED_TABLE = '42P01';

const migrationRowsSchema = z.array(
  z.object({
    migration_name: z.string(),
    finished_at: z.date().nullable(),
    rolled_back_at: z.date().nullable(),
    applied_steps_count: z.number().int().nonnegative(),
    logs: z.string().nullable(),
  }),
);

function isMissingTable(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === PRISMA_RAW_QUERY_FAILED &&
    error.meta?.code === POSTGRES_UNDEFINED_TABLE
  );
}

@Injectable()
export class PrismaMigrationStore extends MigrationStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async listAttempts(): Promise<MigrationAttempt[]> {
    try {
      const rows = await this.prisma.$queryRaw`
        SELECT migration_name, finished_at, rolled_back_at, applied_steps_count, logs
        FROM "_prisma_migrations"
        ORDER BY started_at, id
      `;
      return migrationRowsSchema.parse(rows).map((row) => ({
        name: row.migration_name,
        finishedAt: row.finished_at,
        rolledBackAt: row.rolled_back_at,
        logs: row.logs,
      }));
    } catch (error) {
      if (isMissingTable(error)) {
        return [];
      }
      throw error;
    }
  }
}
