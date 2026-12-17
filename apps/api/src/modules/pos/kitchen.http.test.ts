import type { Server } from 'node:http';

import {
  ERROR_CODES,
  errorResponseSchema,
  kitchenQueueSchema,
  movedKitchenItemSchema,
  orderSchema,
  type OrderItemStatus,
  type RealtimeEvent,
} from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { startPos, type TestRole } from './testing/pos-fixtures';
import { ORDERS, add, open, send, table } from './testing/pos-requests';
import { BRANCH_HN, BRANCH_SG, LATTE, ORG_B, TEA } from './testing/pos-world';

const BAR = '0198e000-0000-7000-8000-000000000001';
const KITCHEN = '0198e000-0000-7000-8000-000000000002';
const QUEUE = '/kitchen/queue';

type Move = { from: OrderItemStatus; to: OrderItemStatus; role?: TestRole };

function move(server: Server, itemId: string, { from, to, role = 'kitchen' }: Move): request.Test {
  return request(server)
    .post(`/kitchen/items/${itemId}/status`)
    .set('x-test-role', role)
    .send({ from, to });
}

async function queue(
  server: Server,
  stationId?: string,
): Promise<ReturnType<typeof kitchenQueueSchema.parse>> {
  const query = stationId ? { branchId: BRANCH_HN, stationId } : { branchId: BRANCH_HN };
  const result = await request(server)
    .get(QUEUE)
    .set('x-test-role', 'kitchen')
    .query(query)
    .expect(200);
  return kitchenQueueSchema.parse(result.body);
}

/** A sent dine-in order: latte to the bar, tea to the kitchen. */
async function sentOrder(server: Server): ReturnType<typeof send> {
  const order = await open(server, await table(server, 'A1'));
  return send(server, await add(server, await add(server, order, LATTE, 1), TEA, 2));
}

function lineOf(order: { items: { id: string; variantId: string }[] }, variantId: string): string {
  const line = order.items.find((item) => item.variantId === variantId);
  if (!line) {
    throw new Error(`No line for ${variantId}`);
  }
  return line.id;
}

describe('send and queue', () => {
  it('when an order is sent then each line goes to its station and shows on that queue', async () => {
    const { server, router } = await startPos();
    router.stations.set(LATTE, BAR).set(TEA, KITCHEN);
    const order = await sentOrder(server);

    expect(order.items).toMatchObject([
      { variantId: LATTE, status: 'sent', stationId: BAR, batch: 1 },
      { variantId: TEA, status: 'sent', stationId: KITCHEN, batch: 1 },
    ]);
    expect(order.items.every((item) => item.sentAt !== null)).toBe(true);
    const all = await queue(server);
    expect(all.tickets).toMatchObject([{ orderId: order.id, tableCode: 'A1', batch: 1 }]);
    expect(all.tickets[0]?.items).toHaveLength(2);
    const bar = await queue(server, BAR);
    expect(bar.tickets[0]?.items).toMatchObject([{ id: lineOf(order, LATTE), quantity: 1 }]);
  });

  it('when the caller works at another branch then the queue is not found', async () => {
    const { server } = await startPos();
    const result = await request(server)
      .get(QUEUE)
      .set('x-test-role', 'kitchen')
      .query({ branchId: BRANCH_SG })
      .expect(404);
    expect(errorResponseSchema.parse(result.body).error.code).toBe(ERROR_CODES.NOT_FOUND);
  });
});

describe('kitchen moves', () => {
  it('when lines are prepared and done then the order status follows its lines', async () => {
    const { server } = await startPos();
    const order = await sentOrder(server);
    const [latte, tea] = [lineOf(order, LATTE), lineOf(order, TEA)];

    const started = await move(server, latte, { from: 'sent', to: 'preparing' }).expect(200);
    expect(movedKitchenItemSchema.parse(started.body)).toMatchObject({
      orderStatus: 'in_progress',
      item: { id: latte, status: 'preparing', readyAt: null },
    });
    await move(server, latte, { from: 'preparing', to: 'ready' }).expect(200);
    const done = await move(server, tea, { from: 'sent', to: 'ready' }).expect(200);
    const moved = movedKitchenItemSchema.parse(done.body);
    expect(moved.orderStatus).toBe('ready');
    expect(moved.item.readyAt).not.toBeNull();
  });

  it('when the line already left the expected status then it answers 409', async () => {
    const { server } = await startPos();
    const latte = lineOf(await sentOrder(server), LATTE);
    await move(server, latte, { from: 'sent', to: 'preparing' }).expect(200);

    const again = await move(server, latte, { from: 'sent', to: 'preparing' }).expect(409);
    expect(errorResponseSchema.parse(again.body).error.code).toBe(ERROR_CODES.CONFLICT);
    const skip = await move(server, latte, { from: 'preparing', to: 'served' }).expect(409);
    expect(errorResponseSchema.parse(skip.body).error.code).toBe(ERROR_CODES.CONFLICT);
  });

  it('when a move is undone then the line and the order go back', async () => {
    const { server } = await startPos();
    const latte = lineOf(await sentOrder(server), LATTE);
    await move(server, latte, { from: 'sent', to: 'preparing' }).expect(200);
    const back = await move(server, latte, { from: 'preparing', to: 'sent' }).expect(200);
    expect(movedKitchenItemSchema.parse(back.body).orderStatus).toBe('confirmed');
  });

  it('when a line moves then the branch hears that the order changed', async () => {
    const { server, bus } = await startPos();
    const order = await sentOrder(server);
    const heard: RealtimeEvent[] = [];
    bus.subscribe((event) => heard.push(event));

    await move(server, lineOf(order, TEA), { from: 'sent', to: 'preparing' }).expect(200);

    expect(heard).toEqual([{ type: 'order.changed', branchId: BRANCH_HN, orderId: order.id }]);
  });
});

describe('serving and permissions', () => {
  it('when the waiter serves every ready line then the order is served', async () => {
    const { server } = await startPos();
    const order = await sentOrder(server);
    for (const id of order.items.map((item) => item.id)) {
      await move(server, id, { from: 'sent', to: 'ready' }).expect(200);
      await move(server, id, { from: 'ready', to: 'served', role: 'waiter' }).expect(200);
    }
    const result = await request(server).get(`${ORDERS}/${order.id}`).expect(200);
    expect(orderSchema.parse(result.body).status).toBe('served');
  });

  it('when a waiter moves a kitchen step then the line is not found', async () => {
    const { server } = await startPos();
    const latte = lineOf(await sentOrder(server), LATTE);
    const result = await move(server, latte, { from: 'sent', to: 'preparing', role: 'waiter' });
    expect(result.status).toBe(404);
  });

  it('when the line belongs to another organization then it is not found', async () => {
    const { server } = await startPos();
    const latte = lineOf(await sentOrder(server), LATTE);
    const result = await request(server)
      .post(`/kitchen/items/${latte}/status`)
      .set('x-test-org', ORG_B)
      .send({ from: 'sent', to: 'preparing' });
    expect(result.status).toBe(404);
  });

  it('when the order is marked ready at once then its started lines are ready too', async () => {
    const { server } = await startPos();
    const order = await sentOrder(server);
    await move(server, lineOf(order, TEA), { from: 'sent', to: 'preparing' }).expect(200);
    const current = orderSchema.parse((await request(server).get(`${ORDERS}/${order.id}`)).body);

    const result = await request(server)
      .post(`${ORDERS}/${order.id}/status`)
      .send({ version: current.version, status: 'ready' })
      .expect(200);

    const ready = orderSchema.parse(result.body);
    expect(ready.status).toBe('ready');
    expect(ready.items.map((item) => item.status)).toEqual(['ready', 'ready']);
  });
});
