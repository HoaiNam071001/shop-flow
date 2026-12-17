import {
  ERROR_CODES,
  errorResponseSchema,
  orderSchema,
  tablePageSchema,
  tableSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { expect, it } from 'vitest';

import { startPos } from './testing/pos-fixtures';
import { BRANCH_HN, BRANCH_OTHER_ORG, BRANCH_SG } from './testing/pos-world';

const tables = (branchId: string): string => `/branches/${branchId}/tables`;

it('manages tables per branch and shows the open order', async () => {
  const { server } = await startPos();
  const created = await request(server)
    .post(tables(BRANCH_HN))
    .set('x-test-role', 'manager')
    .send({ code: 'B1', zone: 'Tầng 1', seats: 4 })
    .expect(201);
  const table = tableSchema.parse(created.body);
  await request(server).post(tables(BRANCH_HN)).send({ code: 'B1' }).expect(409);
  await request(server)
    .post(tables(BRANCH_HN))
    .set('x-test-role', 'waiter')
    .send({ code: 'B2' })
    .expect(403);
  await request(server)
    .post(tables(BRANCH_SG))
    .set('x-test-role', 'manager')
    .send({ code: 'B2' })
    .expect(404);
  await request(server).post(tables(BRANCH_OTHER_ORG)).send({ code: 'B2' }).expect(404);

  const opened = await request(server)
    .post('/orders')
    .set('x-test-role', 'waiter')
    .send({ branchId: BRANCH_HN, channel: 'dine_in', tableId: table.id, guestCount: 2 })
    .expect(201);
  const order = orderSchema.parse(opened.body);
  const list = await request(server)
    .get(tables(BRANCH_HN))
    .set('x-test-role', 'waiter')
    .expect(200);
  expect(tablePageSchema.parse(list.body).items).toMatchObject([
    { id: table.id, openOrderId: order.id },
  ]);

  const busy = await request(server)
    .post('/orders')
    .send({ branchId: BRANCH_HN, channel: 'dine_in', tableId: table.id })
    .expect(409);
  expect(errorResponseSchema.parse(busy.body).error).toMatchObject({
    code: ERROR_CODES.CONFLICT,
    details: { openOrderId: order.id },
  });

  await request(server)
    .post(`/orders/${order.id}/cancel`)
    .send({ version: order.version, reason: 'Khách về' })
    .expect(200);
  const freed = await request(server).get(tables(BRANCH_HN)).expect(200);
  expect(tablePageSchema.parse(freed.body).items[0]?.openOrderId).toBeNull();

  await request(server)
    .patch(`${tables(BRANCH_HN)}/${table.id}`)
    .set('x-test-role', 'manager')
    .send({ isActive: false })
    .expect(200);
  await request(server)
    .post('/orders')
    .send({ branchId: BRANCH_HN, channel: 'dine_in', tableId: table.id })
    .expect(404);
});

it('creates an order once for the same clientId and checks the channel', async () => {
  const { server } = await startPos();
  const body = {
    branchId: BRANCH_HN,
    channel: 'takeaway',
    clientId: '0198f000-0000-7000-8000-0000000000aa',
  };
  const first = await request(server).post('/orders').send(body).expect(201);
  const again = await request(server).post('/orders').send(body).expect(201);
  expect(orderSchema.parse(again.body).id).toBe(orderSchema.parse(first.body).id);
  await request(server)
    .post('/orders')
    .send({ branchId: BRANCH_HN, channel: 'dine_in' })
    .expect(400);
});
