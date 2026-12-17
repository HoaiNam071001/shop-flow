import type { Server } from 'node:http';

import {
  modifierGroupPageSchema,
  modifierGroupSchema,
  modifierSchema,
  productSchema,
  MODIFIERS_PER_GROUP_MAX,
} from '@shopflow/contracts';
import request from 'supertest';
import { it, expect } from 'vitest';

import { CASHIER, ORG_A, ORG_B, startCatalog } from './testing/catalog-fixtures';
import { createCoffeeType } from './testing/catalog-seed';
const path = '/catalog/modifier-groups';
const item = { name: 'Cream', priceDelta: 2000 };
const input = { name: 'Extras', minSelect: 1, maxSelect: 2, modifiers: [item] };
async function create(server: Server, org = ORG_A) {
  const result = await request(server).post(path).set('x-test-org', org).send(input).expect(201);
  return modifierGroupSchema.parse(result.body);
}
it('appends, reprices and deactivates without losing history', async () => {
  const { server } = await startCatalog();
  const group = await create(server);
  const url = path + '/' + group.id;
  const added = await request(server)
    .post(url + '/modifiers')
    .send({ name: 'Ice', priceDelta: 0 })
    .expect(201);
  const modifier = modifierSchema.parse(added.body);
  expect(modifier.sort).toBe(1);
  await request(server)
    .patch(url + '/modifiers/' + modifier.id)
    .send({ priceDelta: 1000, isActive: false })
    .expect(200);
  await request(server).patch(url).send({ minSelect: 3 }).expect(400);
  await request(server).patch(url).send({ maxSelect: 1, name: 'Choices' }).expect(200);
  const result = await request(server).get(path).expect(200);
  expect(modifierGroupPageSchema.parse(result.body).items).toMatchObject([
    {
      name: 'Choices',
      minSelect: 1,
      maxSelect: 1,
      modifiers: [item, { id: modifier.id, priceDelta: 1000, isActive: false }],
    },
  ]);
});
it('restricts access by parent, organization and permission', async () => {
  const { server } = await startCatalog();
  const group = await create(server);
  const other = await create(server, ORG_B);
  const url = path + '/' + group.id;
  await request(server).patch(url).set('x-test-org', ORG_B).send({ name: 'X' }).expect(404);
  await request(server)
    .post(url + '/modifiers')
    .set('x-test-org', ORG_B)
    .send(item)
    .expect(404);
  await request(server)
    .patch(url + '/modifiers/' + String(other.modifiers[0]?.id))
    .send({ isActive: false })
    .expect(404);
  await request(server).post(path).set('x-test-role', CASHIER).send(input).expect(403);
  const result = await request(server).get(path).set('x-test-role', CASHIER).expect(200);
  expect(modifierGroupPageSchema.parse(result.body).items).toEqual([group]);
});
it('pages groups and enforces the capacity on append', async () => {
  const { server } = await startCatalog();
  const result = await request(server)
    .post(path)
    .send({ ...input, modifiers: Array.from({ length: MODIFIERS_PER_GROUP_MAX }, () => item) })
    .expect(201);
  const group = modifierGroupSchema.parse(result.body);
  await request(server)
    .post(path + '/' + group.id + '/modifiers')
    .send(item)
    .expect(409);
  const next = await create(server);
  const first = await request(server).get(path).query({ limit: 1 });
  expect(modifierGroupPageSchema.parse(first.body).nextCursor).toBe(group.id);
  const second = await request(server).get(path).query({ cursor: group.id });
  expect(modifierGroupPageSchema.parse(second.body).items).toEqual([next]);
});
it('replaces ordered links only after checking all owners', async () => {
  const { server } = await startCatalog();
  const type = await createCoffeeType(server);
  const response = await request(server)
    .post('/catalog/products')
    .send({
      productTypeId: type.id,
      name: 'Coffee',
      attributes: { grade: 'a' },
      variants: [{ sku: 'A', basePrice: 10000 }],
    })
    .expect(201);
  const product = productSchema.parse(response.body);
  expect(product.modifierGroupIds).toEqual([]);
  const first = await create(server);
  const last = await create(server);
  const foreign = await create(server, ORG_B);
  const url = '/catalog/products/' + product.id;
  const links = url + '/modifier-groups';
  const body = { modifierGroupIds: [last.id, first.id] };
  const saved = await request(server).put(links).send(body).expect(200);
  expect(productSchema.parse(saved.body)).toMatchObject(body);
  await request(server)
    .put(links)
    .send({ modifierGroupIds: [foreign.id] })
    .expect(404);
  await request(server)
    .put(links)
    .set('x-test-org', ORG_B)
    .send({ modifierGroupIds: [] })
    .expect(404);
  await request(server).put(links).set('x-test-role', CASHIER).send(body).expect(403);
  expect(productSchema.parse((await request(server).get(url)).body)).toMatchObject(body);
  const cleared = await request(server).put(links).send({ modifierGroupIds: [] }).expect(200);
  expect(productSchema.parse(cleared.body).modifierGroupIds).toEqual([]);
});
