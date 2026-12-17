import type { Server } from 'node:http';

import { HttpStatus } from '@nestjs/common';
import { orderSchema, tableSchema, type Order } from '@shopflow/contracts';
import request from 'supertest';

import { BRANCH_HN, ICE_LEVEL_LESS, LATTE } from './pos-world';

export const ORDERS = '/orders';
export const TABLES = `/branches/${BRANCH_HN}/tables`;

export async function table(server: Server, code: string): Promise<string> {
  const result = await request(server).post(TABLES).send({ code }).expect(HttpStatus.CREATED);
  return tableSchema.parse(result.body).id;
}

export async function open(server: Server, tableId: string | null): Promise<Order> {
  const body = tableId
    ? { branchId: BRANCH_HN, channel: 'dine_in', tableId, guestCount: 2 }
    : { branchId: BRANCH_HN, channel: 'takeaway' };
  return orderSchema.parse(
    (await request(server).post(ORDERS).send(body).expect(HttpStatus.CREATED)).body,
  );
}

export async function add(
  server: Server,
  order: Order,
  variantId: string,
  quantity: number,
): Promise<Order> {
  const modifierIds = variantId === LATTE ? [ICE_LEVEL_LESS] : [];
  const body = { version: order.version, variantId, quantity, modifierIds };
  const result = await request(server)
    .post(`${ORDERS}/${order.id}/items`)
    .send(body)
    .expect(HttpStatus.OK);
  return orderSchema.parse(result.body);
}

export async function send(server: Server, order: Order): Promise<Order> {
  const result = await request(server)
    .post(`${ORDERS}/${order.id}/send`)
    .send({ version: order.version })
    .expect(HttpStatus.OK);
  return orderSchema.parse(result.body);
}
