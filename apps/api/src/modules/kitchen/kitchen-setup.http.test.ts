import {
  ERROR_CODES,
  KITCHEN_SETUP_CONFLICTS,
  errorResponseSchema,
  kitchenSetupSchema,
  type KitchenSetup,
  type PrinterInput,
  type StationInput,
} from '@shopflow/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { kitchenTestDatabaseUrl } from '@/config/env.kitchen-test';

import { startKitchenDb, type KitchenDbFixture } from './testing/kitchen-db-fixture';

const HTTP_REDIRECT = 300;
type Role = 'manager' | 'viewer';
type Method = 'post' | 'put' | 'delete';

function station(name: string, settings: Partial<StationInput> = {}): StationInput {
  return {
    name,
    color: '#3e63dd',
    printerId: null,
    productTypeIds: [],
    categoryIds: [],
    autoPrint: true,
    showOnScreen: true,
    ...settings,
  };
}

const LAN_PRINTER: PrinterInput = {
  name: 'Máy in bếp',
  connection: 'lan',
  host: '192.168.1.51',
  port: 9100,
  paperWidth: 80,
  copies: 2,
};

async function shop(fixture: KitchenDbFixture) {
  const seed = await fixture.seed();
  const base = `/branches/${seed.branchId}`;
  const headers = (role: Role) => ({ 'x-fixture-actor': seed.actorId, 'x-fixture-role': role });
  const api = request(fixture.server);
  const send = (method: Method, path: string, body?: object, role: Role = 'manager') =>
    api[method](`${base}${path}`).set(headers(role)).send(body);
  const setup = async (): Promise<KitchenSetup> =>
    kitchenSetupSchema.parse(
      (await api.get(`${base}/kitchen-setup`).set(headers('viewer')).expect(200)).body,
    );
  const write = async (method: Method, path: string, body?: object): Promise<KitchenSetup> => {
    const response = await send(method, path, body);
    if (response.status >= HTTP_REDIRECT) {
      throw new Error(`${method} ${path}: ${JSON.stringify(response.body)}`);
    }
    return kitchenSetupSchema.parse(response.body);
  };
  return { ...seed, base, api, headers, send, setup, write };
}

function stationNamed(setup: KitchenSetup, name: string): KitchenSetup['stations'][number] {
  const found = setup.stations.find((item) => item.name === name);
  if (!found) {
    throw new Error(`No station ${name}`);
  }
  return found;
}

function reason(body: unknown): unknown {
  return errorResponseSchema.parse(body).error.details;
}

describe.skipIf(kitchenTestDatabaseUrl === undefined)('kitchen setup (PostgreSQL HTTP)', () => {
  let fixture: KitchenDbFixture;
  beforeAll(async () => {
    if (kitchenTestDatabaseUrl === undefined) {
      throw new Error('KITCHEN_TEST_DATABASE_URL is required');
    }
    fixture = await startKitchenDb(kitchenTestDatabaseUrl);
  });
  afterAll(async () => {
    await fixture.close();
  });

  it('when the first station is created then it becomes the default and the write is audited', async () => {
    const s = await shop(fixture);
    expect(await s.setup()).toEqual({ stations: [], printers: [], defaultStationId: null });

    await s.write('post', '/stations', station('Pha chế', { productTypeIds: [s.types.drink] }));
    const after = await s.write('post', '/stations', station('Bếp nóng'));

    const bar = stationNamed(after, 'Pha chế');
    expect(after.defaultStationId).toBe(bar.id);
    expect(after.stations.map(({ name }) => name)).toEqual(['Pha chế', 'Bếp nóng']);
    expect(bar.productTypeIds).toEqual([s.types.drink]);
    const audits = await fixture.prisma.auditLog.count({
      where: { branchId: s.branchId, action: 'kitchen_station.create' },
    });
    expect(audits).toBe(2);
  });

  it('when a station takes a route another station had then the route moves', async () => {
    const s = await shop(fixture);
    const first = await s.write(
      'post',
      '/stations',
      station('Bếp', { categoryIds: [s.categories.dessert] }),
    );
    await s.write('post', '/stations', station('Bánh', { categoryIds: [s.categories.dessert] }));

    const after = await s.setup();

    expect(stationNamed(after, 'Bếp').categoryIds).toEqual([]);
    expect(stationNamed(after, 'Bánh').categoryIds).toEqual([s.categories.dessert]);
    expect(first.stations).toHaveLength(1);
  });

  it('when a name repeats in another case then it answers 409 name_taken', async () => {
    const s = await shop(fixture);
    await s.write('post', '/stations', station('Pha chế'));

    const again = await s.send('post', '/stations', station('PHA CHẾ'));

    expect(again.status).toBe(409);
    expect(reason(again.body)).toEqual({ reason: KITCHEN_SETUP_CONFLICTS.nameTaken });
  });

  it('when the station names unusable records then it answers 400 listing them', async () => {
    const s = await shop(fixture);
    const other = await fixture.seed();
    const foreign = await fixture.prisma.printer.create({
      data: { organizationId: s.organizationId, branchId: s.otherBranchId, ...LAN_PRINTER },
    });

    const response = await s.send(
      'post',
      '/stations',
      station('Bếp', {
        printerId: foreign.id,
        productTypeIds: [s.types.retail, s.types.food],
        categoryIds: [other.categories.coffee],
      }),
    );

    expect(response.status).toBe(400);
    expect(errorResponseSchema.parse(response.body).error).toMatchObject({
      code: ERROR_CODES.VALIDATION_FAILED,
      details: {
        printerId: [foreign.id],
        productTypeIds: [s.types.retail],
        categoryIds: [other.categories.coffee],
      },
    });
  });

  it('when the default station is stopped then it answers 409 until another one is default', async () => {
    const s = await shop(fixture);
    await s.write('post', '/stations', station('Bếp'));
    const setup = await s.write('post', '/stations', station('Đóng gói'));
    const kitchen = stationNamed(setup, 'Bếp');
    const packing = stationNamed(setup, 'Đóng gói');

    const refused = await s.send('put', `/stations/${kitchen.id}/active`, { isActive: false });
    await s.write('put', `/stations/${packing.id}/active`, { isActive: false });
    const toStopped = await s.send('put', '/stations/default', { stationId: packing.id });
    await s.write('put', `/stations/${packing.id}/active`, { isActive: true });
    await s.write('put', '/stations/default', { stationId: packing.id });
    const after = await s.write('put', `/stations/${kitchen.id}/active`, { isActive: false });

    expect(refused.status).toBe(409);
    expect(reason(refused.body)).toEqual({ reason: KITCHEN_SETUP_CONFLICTS.defaultStation });
    expect(toStopped.status).toBe(409);
    expect(after.defaultStationId).toBe(packing.id);
    expect(stationNamed(after, 'Bếp').isActive).toBe(false);
  });

  it('when stations are reordered then the list follows, and a stale list answers 409', async () => {
    const s = await shop(fixture);
    await s.write('post', '/stations', station('A'));
    const setup = await s.write('post', '/stations', station('B'));
    const [a, b] = setup.stations.map(({ id }) => id);

    const stale = await s.send('put', '/stations/order', { ids: [b] });
    const after = await s.write('put', '/stations/order', { ids: [b, a] });

    expect(stale.status).toBe(409);
    expect(reason(stale.body)).toEqual({ reason: KITCHEN_SETUP_CONFLICTS.orderMismatch });
    expect(after.stations.map(({ name }) => name)).toEqual(['B', 'A']);
  });

  it('when a printer is still assigned then it cannot be deleted until the station drops it', async () => {
    const s = await shop(fixture);
    const added = await s.write('post', '/printers', LAN_PRINTER);
    const printerId = added.printers[0]?.id ?? '';
    const withStation = await s.write('post', '/stations', station('Bếp', { printerId }));
    const kitchen = stationNamed(withStation, 'Bếp');

    const refused = await s.send('delete', `/printers/${printerId}`);
    await s.write('put', `/stations/${kitchen.id}`, station('Bếp'));
    const after = await s.write('delete', `/printers/${printerId}`);

    expect(added.printers[0]).toMatchObject(LAN_PRINTER);
    expect(refused.status).toBe(409);
    expect(reason(refused.body)).toEqual({ reason: KITCHEN_SETUP_CONFLICTS.printerInUse });
    expect(after.printers).toEqual([]);
  });

  it('when a viewer writes or a manager names another branch then it is refused', async () => {
    const s = await shop(fixture);

    const viewer = await s.send('post', '/printers', LAN_PRINTER, 'viewer');
    const outside = await s.api
      .get(`/branches/${s.otherBranchId}/kitchen-setup`)
      .set(s.headers('manager'));

    expect(viewer.status).toBe(403);
    expect(outside.status).toBe(404);
  });
});
