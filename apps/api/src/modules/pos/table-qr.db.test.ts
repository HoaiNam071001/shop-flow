import { TABLE_QR_TOKEN_LENGTH, tableQrIssuedSchema, tableQrPageSchema } from '@shopflow/contracts';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { floorTestDatabaseUrl } from '@/config/env.floor-test';

import { startFloorDb, type FloorDbFixture } from './testing/floor-db-fixture';

let fixture: FloorDbFixture | undefined;

beforeAll(async () => {
  fixture = floorTestDatabaseUrl ? await startFloorDb(floorTestDatabaseUrl) : undefined;
});
afterAll(async () => {
  await fixture?.close();
});

it.runIf(floorTestDatabaseUrl !== undefined)(
  'stores one unique token per table, replaces it, and keeps other branches out',
  async () => {
    if (!fixture) {
      throw new Error('The floor database fixture did not start');
    }
    const { prisma, server } = fixture;
    const seed = await fixture.seed();
    const headers = { 'x-fixture-actor': seed.actorId, 'x-fixture-role': 'manager' };
    const base = { organizationId: seed.organizationId, branchId: seed.branchId };
    const a = await prisma.posTable.create({ data: { ...base, code: 'A1', zone: 'Tầng 1' } });
    const b = await prisma.posTable.create({ data: { ...base, code: 'A2' } });
    await prisma.posTable.create({ data: { ...base, code: 'OFF', isActive: false } });
    const foreign = await prisma.posTable.create({
      data: { ...base, branchId: seed.otherBranchId, code: 'X1' },
    });
    const url = (tail: string): string => `/branches/${seed.branchId}/${tail}`;

    const first = tableQrIssuedSchema.parse(
      (
        await request(server)
          .post(url(`tables/${a.id}/qr`))
          .set(headers)
          .expect(201)
      ).body,
    );
    const second = tableQrIssuedSchema.parse(
      (
        await request(server)
          .post(url(`tables/${a.id}/qr`))
          .set(headers)
          .expect(201)
      ).body,
    );
    const other = tableQrIssuedSchema.parse(
      (
        await request(server)
          .post(url(`tables/${b.id}/qr`))
          .set(headers)
          .expect(201)
      ).body,
    );
    expect(first.token).toHaveLength(TABLE_QR_TOKEN_LENGTH);
    expect(new Set([first.token, second.token, other.token]).size).toBe(3);
    await request(server)
      .post(url(`tables/${foreign.id}/qr`))
      .set(headers)
      .expect(404);

    const list = tableQrPageSchema.parse(
      (await request(server).get(url('table-qr')).set(headers).expect(200)).body,
    );
    expect(list).toMatchObject({ enabled: false, nextCursor: null });
    expect(list.items.map(({ code, token }) => [code, token])).toEqual([
      ['A1', second.token],
      ['A2', other.token],
    ]);

    await request(server)
      .put(url('table-qr/settings'))
      .set(headers)
      .send({ enabled: true })
      .expect(200);
    const branch = await prisma.branch.findUniqueOrThrow({ where: { id: seed.branchId } });
    expect(branch.qrOrderingEnabled).toBe(true);
    const audit = await prisma.auditLog.findMany({
      where: { organizationId: seed.organizationId, action: { startsWith: 'table_qr.' } },
    });
    expect(audit).toHaveLength(4);
    expect(JSON.stringify(audit)).not.toContain(second.token);
  },
);
