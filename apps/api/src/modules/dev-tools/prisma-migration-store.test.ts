import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '@/prisma/prisma.service';

import { PrismaMigrationStore } from './prisma-migration-store';

async function createStore(
  queryRaw: (sql: TemplateStringsArray) => Promise<unknown>,
): Promise<PrismaMigrationStore> {
  const fixture = await Test.createTestingModule({
    providers: [
      PrismaMigrationStore,
      { provide: PrismaService, useValue: { $queryRaw: queryRaw } },
    ],
  }).compile();
  return fixture.get(PrismaMigrationStore);
}

describe('PrismaMigrationStore', () => {
  it('reads migration attempts using a tagged SELECT', async () => {
    const finishedAt = new Date('2026-12-20T09:00:00Z');
    const queryRaw = vi.fn<(sql: TemplateStringsArray) => Promise<unknown>>().mockResolvedValue([
      {
        migration_name: '01_applied',
        finished_at: finishedAt,
        rolled_back_at: null,
        applied_steps_count: 1,
        logs: null,
      },
    ]);
    const store = await createStore(queryRaw);

    await expect(store.listAttempts()).resolves.toEqual([
      { name: '01_applied', finishedAt, rolledBackAt: null, logs: null },
    ]);
    expect(queryRaw).toHaveBeenCalledWith(
      expect.arrayContaining([expect.stringMatching(/SELECT[\s\S]+FROM "_prisma_migrations"/)]),
    );
  });

  it('treats only an undefined-table error as an empty database', async () => {
    const queryRaw = vi.fn<() => Promise<unknown>>();
    const error = new Prisma.PrismaClientKnownRequestError('raw query failed', {
      code: 'P2010',
      clientVersion: 'test',
      meta: { code: '42P01' },
    });
    const unavailable = new Error('database unavailable');
    queryRaw.mockRejectedValueOnce(error).mockRejectedValueOnce(unavailable);
    const store = await createStore(queryRaw);

    await expect(store.listAttempts()).resolves.toEqual([]);
    await expect(store.listAttempts()).rejects.toBe(unavailable);
  });
});
