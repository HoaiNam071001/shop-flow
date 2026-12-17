import type { Server } from 'node:http';

import {
  ERROR_CODES,
  errorResponseSchema,
  orderSchema,
  splitResultSchema,
  tablePageSchema,
  tableSchema,
  type Order,
} from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { startPos } from './testing/pos-fixtures';
import { BRANCH_HN, BRANCH_SG, ICE_LEVEL_LESS, LATTE, ORG_B, TEA } from './testing/pos-world';

const ORDERS = '/orders';
const TABLES = `/branches/${BRANCH_HN}/tables`;

async function table(server: Server, code: string): Promise<string> {
  const result = await request(server).post(TABLES).send({ code }).expect(201);
  return tableSchema.parse(result.body).id;
}

async function open(server: Server, tableId: string | null): Promise<Order> {
  const body = tableId
    ? { branchId: BRANCH_HN, channel: 'dine_in', tableId, guestCount: 2 }
    : { branchId: BRANCH_HN, channel: 'takeaway' };
  return orderSchema.parse((await request(server).post(ORDERS).send(body).expect(201)).body);
}

async function add(
  server: Server,
  order: Order,
  variantId: string,
  quantity: number,
): Promise<Order> {
  const modifierIds = variantId === LATTE ? [ICE_LEVEL_LESS] : [];
  const body = { version: order.version, variantId, quantity, modifierIds };
  const result = await request(server).post(`${ORDERS}/${order.id}/items`).send(body).expect(200);
  return orderSchema.parse(result.body);
}

async function send(server: Server, order: Order): Promise<Order> {
  const result = await request(server)
    .post(`${ORDERS}/${order.id}/send`)
    .send({ version: order.version })
    .expect(200);
  return orderSchema.parse(result.body);
}

describe('transfer', () => {
  it('when the target table is free then the order and its split bills move there', async () => {
    const { server } = await startPos();
    const [a, b] = [await table(server, 'A1'), await table(server, 'A2')];
    const order = await add(server, await open(server, a), TEA, 2);
    const split = await request(server)
      .post(`${ORDERS}/${order.id}/split`)
      .send({ version: order.version, items: [{ itemId: order.items[0]?.id, quantity: 1 }] })
      .expect(200);
    const { order: main, split: bill } = splitResultSchema.parse(split.body);
    const moved = await request(server)
      .post(`${ORDERS}/${main.id}/transfer`)
      .send({ version: main.version, tableId: b })
      .expect(200);
    expect(orderSchema.parse(moved.body).tableId).toBe(b);
    const tables = tablePageSchema.parse((await request(server).get(TABLES).expect(200)).body);
    expect(tables.items).toMatchObject([
      { id: a, openOrderId: null, openOrderIds: [] },
      { id: b, openOrderId: main.id, openOrderIds: [main.id, bill.id] },
    ]);
  });

  it('when the target table is busy then it answers 409 with its order', async () => {
    const { server } = await startPos();
    const [a, b] = [await table(server, 'A1'), await table(server, 'A2')];
    const order = await open(server, a);
    const other = await open(server, b);
    const result = await request(server)
      .post(`${ORDERS}/${order.id}/transfer`)
      .send({ version: order.version, tableId: b })
      .expect(409);
    expect(errorResponseSchema.parse(result.body).error).toMatchObject({
      code: ERROR_CODES.CONFLICT,
      details: { openOrderId: other.id },
    });
    const takeaway = await open(server, null);
    await request(server)
      .post(`${ORDERS}/${takeaway.id}/transfer`)
      .send({ version: 0, tableId: a })
      .expect(409);
  });
});

describe('merge', () => {
  it('when two tables merge then lines move with renumbered batches and the source closes', async () => {
    const { server, audit } = await startPos();
    const [a, b] = [await table(server, 'A1'), await table(server, 'A2')];
    const target = await send(server, await add(server, await open(server, a), TEA, 1));
    const source = await send(server, await add(server, await open(server, b), LATTE, 1));
    const pending = await add(server, source, TEA, 1);
    const result = await request(server)
      .post(`${ORDERS}/${target.id}/merge`)
      .send({ version: target.version, sourceOrderId: source.id, sourceVersion: pending.version })
      .expect(200);
    const merged = orderSchema.parse(result.body);
    expect(merged).toMatchObject({ status: 'confirmed', guestCount: 4, subtotal: 110_000 });
    expect(merged.items.map((item) => [item.name, item.batch])).toEqual([
      ['Trà đào', 1],
      ['Latte (M)', 2],
      ['Trà đào', null],
    ]);
    const closed = orderSchema.parse(
      (await request(server).get(`${ORDERS}/${source.id}`).expect(200)).body,
    );
    expect(closed).toMatchObject({
      status: 'merged',
      mergedIntoId: target.id,
      items: [],
      total: 0,
    });
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'order.merge' }));
    const tables = tablePageSchema.parse((await request(server).get(TABLES).expect(200)).body);
    expect(tables.items.map((t) => t.openOrderIds.length)).toEqual([1, 0]);
  });

  it('when a version is stale or the order is foreign then nothing is merged', async () => {
    const { server } = await startPos();
    const target = await open(server, null);
    const source = await add(server, await open(server, null), TEA, 1);
    const stale = await request(server)
      .post(`${ORDERS}/${target.id}/merge`)
      .send({ version: 0, sourceOrderId: source.id, sourceVersion: 0 })
      .expect(409);
    expect(errorResponseSchema.parse(stale.body).error.code).toBe(
      ERROR_CODES.ORDER_VERSION_CONFLICT,
    );
    const sg = orderSchema.parse(
      (
        await request(server)
          .post(ORDERS)
          .send({ branchId: BRANCH_SG, channel: 'takeaway' })
          .expect(201)
      ).body,
    );
    await request(server)
      .post(`${ORDERS}/${target.id}/merge`)
      .send({ version: 0, sourceOrderId: sg.id, sourceVersion: 0 })
      .expect(404);
    await request(server)
      .post(`${ORDERS}/${target.id}/merge`)
      .set('x-test-org', ORG_B)
      .send({ version: 0, sourceOrderId: source.id, sourceVersion: 1 })
      .expect(404);
    await request(server)
      .post(`${ORDERS}/${target.id}/merge`)
      .send({ version: 0, sourceOrderId: target.id, sourceVersion: 0 })
      .expect(400);
    const unchanged = orderSchema.parse(
      (await request(server).get(`${ORDERS}/${source.id}`).expect(200)).body,
    );
    expect(unchanged).toMatchObject({ status: 'draft', version: 1 });
  });
});

describe('split', () => {
  it('when part of a line moves then both bills are repriced at the same table', async () => {
    const { server } = await startPos();
    const a = await table(server, 'A1');
    const order = await send(
      server,
      await add(server, await add(server, await open(server, a), TEA, 3), LATTE, 1),
    );
    const [tea, latte] = order.items;
    const result = await request(server)
      .post(`${ORDERS}/${order.id}/split`)
      .send({
        version: order.version,
        items: [
          { itemId: tea?.id, quantity: 1 },
          { itemId: latte?.id, quantity: 1 },
        ],
      })
      .expect(200);
    const { order: rest, split } = splitResultSchema.parse(result.body);
    expect(rest).toMatchObject({
      subtotal: 60_000,
      items: [{ quantity: 2, lineTotal: 60_000, taxAmount: 5_455 }],
    });
    expect(split).toMatchObject({
      tableId: a,
      splitFromId: order.id,
      status: 'confirmed',
      subtotal: 80_000,
      pricesIncludeTax: true,
    });
    expect(split.items).toMatchObject([
      { name: 'Trà đào', quantity: 1, batch: 1, status: 'sent' },
      { id: latte?.id, batch: 1, status: 'sent' },
    ]);
    const tables = tablePageSchema.parse((await request(server).get(TABLES).expect(200)).body);
    expect(tables.items[0]?.openOrderIds).toEqual([order.id, split.id]);
  });

  it('when everything would move or a line is unknown then the split is refused', async () => {
    const { server } = await startPos();
    const order = await add(server, await open(server, null), TEA, 2);
    const itemId = order.items[0]?.id;
    for (const items of [
      [{ itemId, quantity: 2 }],
      [{ itemId, quantity: 3 }],
      [{ itemId: LATTE, quantity: 1 }],
    ]) {
      await request(server)
        .post(`${ORDERS}/${order.id}/split`)
        .send({ version: order.version, items })
        .expect(400);
    }
    const forbidden = await request(server)
      .post(`${ORDERS}/${order.id}/split`)
      .set('x-test-role', 'kitchen')
      .send({ version: order.version, items: [{ itemId, quantity: 1 }] })
      .expect(403);
    expect(errorResponseSchema.parse(forbidden.body).error.code).toBe(ERROR_CODES.FORBIDDEN);
  });

  it('when the main order merges into its own split bill then that bill becomes the main one', async () => {
    const { server } = await startPos();
    const a = await table(server, 'A1');
    const order = await add(server, await open(server, a), TEA, 3);
    const itemId = order.items[0]?.id;
    const first = splitResultSchema.parse(
      (
        await request(server)
          .post(`${ORDERS}/${order.id}/split`)
          .send({ version: 1, items: [{ itemId, quantity: 1 }] })
          .expect(200)
      ).body,
    );
    const second = splitResultSchema.parse(
      (
        await request(server)
          .post(`${ORDERS}/${order.id}/split`)
          .send({ version: 2, items: [{ itemId, quantity: 1 }] })
          .expect(200)
      ).body,
    );
    await request(server)
      .post(`${ORDERS}/${first.split.id}/merge`)
      .send({ version: 0, sourceOrderId: order.id, sourceVersion: second.order.version })
      .expect(200);
    const tables = tablePageSchema.parse((await request(server).get(TABLES).expect(200)).body);
    expect(tables.items[0]).toMatchObject({
      openOrderId: first.split.id,
      openOrderIds: [first.split.id, second.split.id],
    });
    const other = orderSchema.parse(
      (await request(server).get(`${ORDERS}/${second.split.id}`).expect(200)).body,
    );
    expect(other.splitFromId).toBe(first.split.id);
  });
});
