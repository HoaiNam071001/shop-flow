import {
  ERROR_CODES,
  errorResponseSchema,
  floorPlanViewSchema,
  savedFloorPlanSchema,
  tableSchema,
  type FloorPlan,
} from '@shopflow/contracts';
import request from 'supertest';
import { afterAll, assert, beforeAll, describe, expect, it } from 'vitest';

import { floorTestDatabaseUrl } from '@/config/env.floor-test';

import { startFloorDb, type FloorDbFixture } from './testing/floor-db-fixture';

function plan(version = 0): FloorPlan {
  return {
    version,
    zones: [
      {
        name: 'Tầng 1',
        width: 8,
        height: 6,
        decor: [{ kind: 'door', cells: [[0, 0]] }],
        tables: [
          { code: 'A1', seats: 2, cells: [[1, 0]] },
          {
            code: 'B2',
            seats: 4,
            cells: [
              [2, 0],
              [2, 1],
            ],
          },
        ],
      },
    ],
  };
}

type Role = 'manager' | 'viewer';

async function branch(fixture: FloorDbFixture) {
  const seed = await fixture.seed();
  const url = `/branches/${seed.branchId}/floor-plan`;
  const tables = `/branches/${seed.branchId}/tables`;
  const api = request(fixture.server);
  const actor = { 'x-fixture-actor': seed.actorId };
  return {
    ...seed,
    api,
    actor,
    tables,
    get: (role: Role = 'manager') => api.get(url).set({ ...actor, 'x-fixture-role': role }),
    put: (body: FloorPlan, role: Role = 'manager') =>
      api
        .put(url)
        .set({ ...actor, 'x-fixture-role': role })
        .send(body),
  };
}

describe.skipIf(floorTestDatabaseUrl === undefined)('floor plan (PostgreSQL HTTP)', () => {
  let fixture: FloorDbFixture;
  let close: FloorDbFixture['close'] | undefined;
  beforeAll(async () => {
    if (floorTestDatabaseUrl === undefined) {
      throw new Error('FLOOR_TEST_DATABASE_URL is required');
    }
    fixture = await startFloorDb(floorTestDatabaseUrl);
    close = fixture.close;
  });
  afterAll(async () => {
    await close?.();
  });

  it('creates, updates and removes rows atomically, syncs the POS zone and audits the save', async () => {
    const shop = await branch(fixture);
    const initial = floorPlanViewSchema.parse((await shop.get('viewer').expect(200)).body);
    expect(initial).toEqual({ version: 0, zones: [], unassigned: [] });
    const saved = savedFloorPlanSchema.parse(
      (await shop.put(plan(initial.version)).expect(200)).body,
    );
    const zone = saved.zones[0];
    const kept = zone?.tables[0];
    const deleted = zone?.tables[1];
    expect(kept?.cells).toEqual([[1, 0]]);
    assert(zone?.id && kept && deleted);
    const changed = await shop
      .put({
        version: saved.version,
        zones: [
          {
            ...zone,
            name: 'Sân vườn',
            tables: [{ id: kept.id, code: 'A2', seats: 3, cells: [[3, 2]] }],
          },
        ],
      })
      .expect(200);
    expect(savedFloorPlanSchema.parse(changed.body).zones[0]?.tables[0]).toMatchObject({
      id: kept.id,
      code: 'A2',
      seats: 3,
      cells: [[3, 2]],
    });
    expect(await fixture.prisma.posTable.findUnique({ where: { id: kept.id } })).toMatchObject({
      zone: 'Sân vườn',
      zoneId: zone.id,
      sort: 0,
    });
    expect(await fixture.prisma.posTable.findUnique({ where: { id: deleted.id } })).toBeNull();
    expect(
      await fixture.prisma.auditLog.count({
        where: { branchId: shop.branchId, action: 'floor_plan.update', actorId: shop.actorId },
      }),
    ).toBe(2);
  });

  it('rejects removing a table with an open order and archives it after the order closes', async () => {
    const shop = await branch(fixture);
    const saved = savedFloorPlanSchema.parse((await shop.put(plan()).expect(200)).body);
    const table = saved.zones[0]?.tables[0];
    if (!table) {
      throw new Error('Expected table');
    }
    const order = await fixture.prisma.order.create({
      data: {
        organizationId: shop.organizationId,
        branchId: shop.branchId,
        tableId: table.id,
        code: 'ORD1',
        channel: 'dine_in',
        pricesIncludeTax: true,
        createdById: shop.actorId,
      },
    });
    const removal = { version: saved.version, zones: [] };
    const rejected = await shop.put(removal).expect(409);
    expect(errorResponseSchema.parse(rejected.body).error).toMatchObject({
      code: ERROR_CODES.CONFLICT,
      details: { reason: 'open_order', codes: ['A1'] },
    });
    expect(floorPlanViewSchema.parse((await shop.get().expect(200)).body)).toMatchObject({
      version: saved.version,
      zones: saved.zones,
    });
    await fixture.prisma.order.update({ where: { id: order.id }, data: { status: 'cancelled' } });
    const cleared = savedFloorPlanSchema.parse((await shop.put(removal).expect(200)).body);
    expect(cleared.archivedTableIds).toEqual([table.id]);
    expect(await fixture.prisma.posTable.findUnique({ where: { id: table.id } })).toMatchObject({
      isActive: false,
      zoneId: null,
    });
    expect(await fixture.prisma.order.findUnique({ where: { id: order.id } })).toMatchObject({
      tableId: table.id,
    });
    const restored = await shop
      .put({
        version: cleared.version,
        zones: [
          {
            name: 'Tầng 1',
            width: 2,
            height: 2,
            decor: [],
            tables: [{ id: table.id, code: table.code, seats: 2, cells: [[1, 0]] }],
          },
        ],
      })
      .expect(200);
    expect(savedFloorPlanSchema.parse(restored.body).zones[0]?.tables[0]?.id).toBe(table.id);
  });

  it('rejects concurrent saves and advances the version for legacy table writes', async () => {
    const shop = await branch(fixture);
    const results = await Promise.all([shop.put(plan()), shop.put(plan())]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    const before = floorPlanViewSchema.parse((await shop.get().expect(200)).body);
    const legacy = await shop.api
      .post(shop.tables)
      .set({ ...shop.actor, 'x-fixture-role': 'manager' })
      .send({ code: 'LEGACY', zone: 'tẦnG 1' })
      .expect(201);
    const legacyTable = tableSchema.parse(legacy.body);
    expect(legacyTable).toMatchObject({ zone: 'Tầng 1', zoneId: before.zones[0]?.id, cells: null });
    const conflict = await shop.put(plan(before.version)).expect(409);
    expect(errorResponseSchema.parse(conflict.body).error.details).toEqual({ reason: 'stale' });
    const moved = await shop.api
      .patch(`${shop.tables}/${legacyTable.id}`)
      .set({ ...shop.actor, 'x-fixture-role': 'manager' })
      .send({ zone: 'Tầng 2' })
      .expect(200);
    expect(tableSchema.parse(moved.body)).toMatchObject({ zone: 'Tầng 2', cells: null });
    expect(floorPlanViewSchema.parse((await shop.get().expect(200)).body).zones).toHaveLength(2);
  });

  it('rejects missing permissions, out-of-scope branches and unowned ids in the plan', async () => {
    const shop = await branch(fixture);
    const outside = await branch(fixture);
    const saved = savedFloorPlanSchema.parse((await outside.put(plan()).expect(200)).body);
    await shop.put(plan(), 'viewer').expect(403);
    await shop.api.get(`/branches/${shop.otherBranchId}/floor-plan`).set(shop.actor).expect(404);
    await shop.api
      .put(`/branches/${outside.branchId}/floor-plan`)
      .set({ ...shop.actor, 'x-fixture-role': 'manager' })
      .send(plan())
      .expect(404);
    const ours = plan();
    const zone = ours.zones[0];
    const table = saved.zones[0]?.tables[0];
    if (!zone || !table) {
      throw new Error('Expected fixtures');
    }
    zone.tables = [{ id: table.id, code: table.code, seats: 2, cells: [[1, 0]] }];
    await shop.put(ours).expect(404);
    expect(floorPlanViewSchema.parse((await shop.get().expect(200)).body).zones).toEqual([]);
  });
});
