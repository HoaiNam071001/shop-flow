import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { Prisma } from '@prisma/client';
import { expect, it } from 'vitest';

import { floorTestDatabaseUrl } from '@/config/env.floor-test';
import { PrismaService } from '@/prisma/prisma.service';

const migration = resolve('prisma/migrations/20261226000000_floor_zones_layout/migration.sql');
const rollback = new Error('Roll back the isolated backfill fixture');

it.runIf(floorTestDatabaseUrl !== undefined)(
  'backfills UUIDv7 zones, links named legacy tables and leaves null zones unassigned',
  async () => {
    const db = new PrismaService({ datasourceUrl: floorTestDatabaseUrl });
    const source = await readFile(migration, 'utf8');
    const statements = source
      .split(';')
      .map((statement) => statement.trim())
      .filter((statement) => statement !== '' && statement !== 'BEGIN' && statement !== 'COMMIT');
    try {
      await expect(
        db.$transaction(async (tx) => {
          await tx.$executeRaw`CREATE SCHEMA floor_backfill_fixture`;
          await tx.$executeRaw`SET LOCAL search_path TO floor_backfill_fixture, public`;
          await tx.$executeRaw`CREATE TABLE organizations (id uuid PRIMARY KEY)`;
          await tx.$executeRaw`CREATE TABLE branches (id uuid PRIMARY KEY)`;
          await tx.$executeRaw`CREATE TABLE "tables" (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL,
        branch_id uuid NOT NULL, zone text, sort int NOT NULL, code text NOT NULL
      )`;
          const organization = '0198a000-0000-7000-8000-000000000001';
          const branch = '0198b000-0000-7000-8000-000000000001';
          await tx.$executeRaw`INSERT INTO organizations VALUES (${organization}::uuid)`;
          await tx.$executeRaw`INSERT INTO branches VALUES (${branch}::uuid)`;
          await tx.$executeRaw`INSERT INTO "tables" (organization_id, branch_id, zone, sort, code)
        VALUES (${organization}::uuid, ${branch}::uuid, 'Tầng 1', 0, 'A1'),
               (${organization}::uuid, ${branch}::uuid, 'tầng 1', 1, 'A2'),
               (${organization}::uuid, ${branch}::uuid, NULL, 2, 'A3')`;
          for (const statement of statements) {
            // Executes only checked-in migration SQL in the isolated fixture schema.
            await tx.$executeRaw(Prisma.raw(statement));
          }
          const zones = await tx.$queryRaw<
            { id: string; name: string; width: number; height: number; decor: unknown }[]
          >`SELECT id::text, name, width, height, decor FROM floor_zones`;
          expect(zones).toHaveLength(1);
          expect(zones[0]?.id).toMatch(
            /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
          );
          expect(zones[0]).toMatchObject({ name: 'Tầng 1', width: 17, height: 11, decor: [] });
          const tables =
            await tx.$queryRaw`SELECT code, zone, zone_id IS NOT NULL AS linked, layout FROM "tables" ORDER BY code`;
          expect(tables).toEqual([
            { code: 'A1', zone: 'Tầng 1', linked: true, layout: null },
            { code: 'A2', zone: 'Tầng 1', linked: true, layout: null },
            { code: 'A3', zone: null, linked: false, layout: null },
          ]);
          throw rollback;
        }),
      ).rejects.toBe(rollback);
    } finally {
      await db.$disconnect();
    }
  },
);
