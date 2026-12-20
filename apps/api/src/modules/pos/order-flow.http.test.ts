import { type Server } from 'node:http';

import {
  ERROR_CODES,
  errorResponseSchema,
  orderSchema,
  type Order,
  type OrderFlow,
  type OrderStatus,
} from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { startPos, type TestRole } from './testing/pos-fixtures';
import { BRANCH_HN, BRANCH_SG, TEA } from './testing/pos-world';

const NO_KITCHEN: OrderFlow = { optionalSteps: ['served'] };

async function confirmedOrder(server: Server, branchId = BRANCH_HN): Promise<Order> {
  const created = await request(server)
    .post('/orders')
    .send({ branchId, channel: 'takeaway' })
    .expect(201);
  const { id, version } = orderSchema.parse(created.body);
  const added = await request(server)
    .post(`/orders/${id}/items`)
    .send({ version, variantId: TEA, quantity: 1 })
    .expect(200);
  const sent = await request(server)
    .post(`/orders/${id}/send`)
    .send({ version: orderSchema.parse(added.body).version })
    .expect(200);
  const order = orderSchema.parse(sent.body);
  expect(order.status).toBe('confirmed');
  return order;
}

function changeStatus(server: Server, order: Order, status: OrderStatus, role: TestRole) {
  return request(server)
    .post(`/orders/${order.id}/status`)
    .set('x-test-role', role)
    .send({ version: order.version, status });
}

describe('branch order flow', () => {
  it.each(['kitchen', 'waiter'] as const)(
    'reports disabled kitchen steps to %s and lets the waiter serve the order',
    async (role) => {
      const { server, world } = await startPos();
      world.orderFlows.set(BRANCH_HN, NO_KITCHEN);
      const order = await confirmedOrder(server);

      for (const status of ['in_progress', 'ready'] as const) {
        const refused = await changeStatus(server, order, status, role).expect(409);
        expect(errorResponseSchema.parse(refused.body).error.code).toBe(
          ERROR_CODES.ORDER_STEP_DISABLED,
        );
      }
      const served = await changeStatus(server, order, 'served', 'waiter').expect(200);
      expect(orderSchema.parse(served.body).status).toBe('served');
    },
  );

  it('reports a disabled serving step even when kitchen steps are also disabled', async () => {
    const { server, world } = await startPos();
    world.orderFlows.set(BRANCH_HN, { optionalSteps: [] });
    const order = await confirmedOrder(server);
    const refused = await changeStatus(server, order, 'served', 'waiter').expect(409);
    expect(errorResponseSchema.parse(refused.body).error.code).toBe(
      ERROR_CODES.ORDER_STEP_DISABLED,
    );
  });

  it('reads the current flow when an in-progress order moves forward', async () => {
    const { server, world } = await startPos();
    const order = await confirmedOrder(server);
    const started = await changeStatus(server, order, 'in_progress', 'kitchen').expect(200);
    const inProgress = orderSchema.parse(started.body);
    world.orderFlows.set(BRANCH_HN, NO_KITCHEN);

    const served = await changeStatus(server, inProgress, 'served', 'waiter').expect(200);
    expect(orderSchema.parse(served.body).status).toBe('served');
  });

  it('isolates configurations and authorization by the order branch', async () => {
    const { server, world } = await startPos();
    world.orderFlows.set(BRANCH_SG, NO_KITCHEN);
    const retail = await confirmedOrder(server, BRANCH_SG);
    const kitchen = await confirmedOrder(server, BRANCH_HN);

    await changeStatus(server, retail, 'in_progress', 'waiter').expect(404);
    const refused = await changeStatus(server, retail, 'in_progress', 'owner').expect(409);
    expect(errorResponseSchema.parse(refused.body).error.code).toBe(
      ERROR_CODES.ORDER_STEP_DISABLED,
    );
    await changeStatus(server, retail, 'served', 'owner').expect(200);
    await changeStatus(server, kitchen, 'served', 'owner').expect(409);
    await changeStatus(server, kitchen, 'in_progress', 'owner').expect(200);
  });
});
