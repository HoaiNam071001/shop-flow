import type { Server } from 'node:http';

import {
  ERROR_CODES,
  errorResponseSchema,
  orderPageSchema,
  orderSchema,
  type Order,
} from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { startPos } from './testing/pos-fixtures';
import {
  BRANCH_HN,
  BRANCH_OTHER_ORG,
  BRANCH_SG,
  EXTRA_SHOT,
  ICE_LEVEL_LESS,
  LATTE,
  ORG_B,
  TEA,
} from './testing/pos-world';

const ORDERS = '/orders';

async function takeaway(server: Server, branchId = BRANCH_HN): Promise<Order> {
  const result = await request(server)
    .post(ORDERS)
    .send({ branchId, channel: 'takeaway' })
    .expect(201);
  return orderSchema.parse(result.body);
}

async function addLatte(server: Server, order: Order, quantity = 2): Promise<Order> {
  const result = await request(server)
    .post(`${ORDERS}/${order.id}/items`)
    .send({
      version: order.version,
      variantId: LATTE,
      quantity,
      modifierIds: [EXTRA_SHOT, ICE_LEVEL_LESS],
    })
    .expect(200);
  return orderSchema.parse(result.body);
}

it('refuses to add a variant outside the order branch sale scope', async () => {
  const { server, world } = await startPos();
  world.saleScopes.set(TEA, { mode: 'only', branchIds: [BRANCH_SG] });
  const order = await takeaway(server);
  const result = await request(server)
    .post(`${ORDERS}/${order.id}/items`)
    .send({ version: order.version, variantId: TEA, quantity: 1 })
    .expect(404);
  expect(errorResponseSchema.parse(result.body).error.code).toBe(ERROR_CODES.NOT_FOUND);
  const unchanged = await request(server).get(`${ORDERS}/${order.id}`).expect(200);
  expect(orderSchema.parse(unchanged.body)).toMatchObject({ items: [], version: order.version });
});

describe('order lines and totals', () => {
  it('snapshots lines and computes VAT inside prices for an inclusive branch', async () => {
    const { server } = await startPos();
    const order = await takeaway(server);
    expect(order).toMatchObject({
      status: 'draft',
    });
    expect(order.code).toMatch(/^HN01-\d{8}-0001$/);
    const withLatte = await addLatte(server, order);
    const result = await request(server)
      .post(`${ORDERS}/${order.id}/items`)
      .send({ version: withLatte.version, variantId: TEA, quantity: 1 })
      .expect(200);
    const saved = orderSchema.parse(result.body);
    expect(saved.items[0]).toMatchObject({
      name: 'Latte (M)',
      unitPrice: 50_000,
      lineTotal: 120_000,
      taxAmount: 8_889,
      status: 'pending',
      batch: null,
      modifiers: [{ modifierId: EXTRA_SHOT, priceDelta: 10_000 }, { modifierId: ICE_LEVEL_LESS }],
    });
    expect(saved).toMatchObject({
      pricesIncludeTax: true,
      subtotal: 150_000,
      taxTotal: 11_616,
      total: 150_000,
      version: 2,
    });
  });

  it('adds VAT on top for an exclusive branch', async () => {
    const { server } = await startPos();
    const saved = await addLatte(server, await takeaway(server, BRANCH_SG));
    expect(saved).toMatchObject({
      pricesIncludeTax: false,
      subtotal: 120_000,
      taxTotal: 9_600,
      total: 129_600,
    });
  });

  it('refuses a modifier choice outside the group limits', async () => {
    const { server } = await startPos();
    const order = await takeaway(server);
    const result = await request(server)
      .post(`${ORDERS}/${order.id}/items`)
      .send({ version: order.version, variantId: LATTE, quantity: 1, modifierIds: [EXTRA_SHOT] })
      .expect(400);
    expect(errorResponseSchema.parse(result.body).error.code).toBe(ERROR_CODES.VALIDATION_FAILED);
  });

  it('answers 409 with the current version when the client is stale', async () => {
    const { server } = await startPos();
    const order = await takeaway(server);
    await addLatte(server, order);
    const result = await request(server)
      .post(`${ORDERS}/${order.id}/items`)
      .send({ version: order.version, variantId: TEA, quantity: 1 })
      .expect(409);
    expect(errorResponseSchema.parse(result.body).error).toMatchObject({
      code: ERROR_CODES.ORDER_VERSION_CONFLICT,
      details: { currentVersion: 1 },
    });
  });

  it('edits and removes pending lines, then freezes them once sent', async () => {
    const { server, audit } = await startPos();
    const added = await addLatte(server, await takeaway(server));
    const line = `${ORDERS}/${added.id}/items/${String(added.items[0]?.id)}`;
    const edited = orderSchema.parse(
      (await request(server).patch(line).send({ version: added.version, quantity: 1 }).expect(200))
        .body,
    );
    expect(edited).toMatchObject({ subtotal: 60_000, items: [{ quantity: 1, lineTotal: 60_000 }] });
    const sent = orderSchema.parse(
      (
        await request(server)
          .post(`${ORDERS}/${added.id}/send`)
          .send({ version: edited.version })
          .expect(200)
      ).body,
    );
    expect(sent).toMatchObject({ status: 'confirmed', items: [{ status: 'sent', batch: 1 }] });
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'order.send' }));
    await request(server).patch(line).send({ version: sent.version, quantity: 3 }).expect(409);
    await request(server)
      .delete(`${line}?version=${String(sent.version)}`)
      .expect(409);
    await request(server)
      .post(`${ORDERS}/${added.id}/send`)
      .send({ version: sent.version })
      .expect(409);
    const more = await addLatte(server, sent, 1);
    const second = orderSchema.parse(
      (
        await request(server)
          .post(`${ORDERS}/${added.id}/send`)
          .send({ version: more.version })
          .expect(200)
      ).body,
    );
    expect(second.items.map((item) => item.batch)).toEqual([1, 2]);
    const removable = await addLatte(server, second, 1);
    const removed = await request(server)
      .delete(
        `${ORDERS}/${added.id}/items/${String(removable.items[2]?.id)}?version=${String(removable.version)}`,
      )
      .expect(200);
    expect(orderSchema.parse(removed.body).items).toHaveLength(2);
  });
});

describe('order lifecycle and access', () => {
  it('lets a waiter cancel a draft but needs order.void once confirmed', async () => {
    const { server } = await startPos();
    const draft = await takeaway(server);
    await request(server)
      .post(`${ORDERS}/${draft.id}/cancel`)
      .set('x-test-role', 'waiter')
      .send({ version: 0, reason: 'Khách đổi ý' })
      .expect(200);
    const added = await addLatte(server, await takeaway(server));
    const sent = await request(server)
      .post(`${ORDERS}/${added.id}/send`)
      .send({ version: added.version })
      .expect(200);
    const version = orderSchema.parse(sent.body).version;
    const cancel = { version, reason: 'Hết nguyên liệu' };
    await request(server)
      .post(`${ORDERS}/${added.id}/cancel`)
      .set('x-test-role', 'waiter')
      .send(cancel)
      .expect(404);
    const done = await request(server)
      .post(`${ORDERS}/${added.id}/cancel`)
      .set('x-test-role', 'manager')
      .send(cancel)
      .expect(200);
    expect(orderSchema.parse(done.body).status).toBe('cancelled');
  });

  it('moves through the kitchen statuses with the matching permission', async () => {
    const { server } = await startPos();
    const added = await addLatte(server, await takeaway(server));
    let version = orderSchema.parse(
      (
        await request(server)
          .post(`${ORDERS}/${added.id}/send`)
          .send({ version: added.version })
          .expect(200)
      ).body,
    ).version;
    const status = `${ORDERS}/${added.id}/status`;
    await request(server)
      .post(status)
      .set('x-test-role', 'waiter')
      .send({ version, status: 'in_progress' })
      .expect(404);
    for (const next of ['in_progress', 'ready'] as const) {
      const moved = await request(server)
        .post(status)
        .set('x-test-role', 'kitchen')
        .send({ version, status: next })
        .expect(200);
      version = orderSchema.parse(moved.body).version;
    }
    await request(server)
      .post(status)
      .set('x-test-role', 'waiter')
      .send({ version, status: 'paid' })
      .expect(409);
    const served = await request(server)
      .post(status)
      .set('x-test-role', 'waiter')
      .send({ version, status: 'served' })
      .expect(200);
    expect(orderSchema.parse(served.body).status).toBe('served');
  });

  it('hides orders of other branches and organizations', async () => {
    const { server } = await startPos();
    const sg = await takeaway(server, BRANCH_SG);
    const hidden = await request(server)
      .get(`${ORDERS}/${sg.id}`)
      .set('x-test-role', 'waiter')
      .expect(404);
    expect(errorResponseSchema.parse(hidden.body).error.code).toBe(ERROR_CODES.NOT_FOUND);
    await request(server).get(`${ORDERS}/${sg.id}`).set('x-test-org', ORG_B).expect(404);
    await request(server)
      .post(ORDERS)
      .set('x-test-role', 'waiter')
      .send({ branchId: BRANCH_SG, channel: 'takeaway' })
      .expect(404);
    await request(server)
      .post(ORDERS)
      .send({ branchId: BRANCH_OTHER_ORG, channel: 'takeaway' })
      .expect(404);
    await request(server)
      .get(`${ORDERS}?branchId=${BRANCH_SG}`)
      .set('x-test-role', 'waiter')
      .expect(404);
    await request(server)
      .get(`${ORDERS}?branchId=${BRANCH_HN}`)
      .set('x-test-role', 'kitchen')
      .expect(403);
  });

  it('pages the branch orders newest first', async () => {
    const { server } = await startPos();
    const first = await takeaway(server);
    const second = await takeaway(server);
    const page = orderPageSchema.parse(
      (await request(server).get(`${ORDERS}?branchId=${BRANCH_HN}&limit=1`).expect(200)).body,
    );
    expect(page.items.map((o) => o.id)).toEqual([second.id]);
    expect(second.code.endsWith('-0002')).toBe(true);
    const next = orderPageSchema.parse(
      (
        await request(server)
          .get(`${ORDERS}?branchId=${BRANCH_HN}&limit=1&cursor=${String(page.nextCursor)}`)
          .expect(200)
      ).body,
    );
    expect(next.items.map((o) => o.id)).toEqual([first.id]);
  });
});
