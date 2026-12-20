import { productPageSchema, productSchema } from '@shopflow/contracts';
import request from 'supertest';
import { expect, it } from 'vitest';

import { CASHIER, ORG_B, startCatalog } from './testing/catalog-fixtures';
import { createCoffeeType, createSizeGroup } from './testing/catalog-seed';

const products = '/catalog/products';

it('applies a name or SKU search before paginating and combines it with filters', async () => {
  const { server } = await startCatalog();
  const type = await createCoffeeType(server);
  for (const [name, sku] of [
    ['Bánh mì', 'CA-PHE-1'],
    ['Cà phê đá', 'COFFEE-2'],
    ['Nước suối', 'WATER'],
  ]) {
    await request(server)
      .post(products)
      .send({
        productTypeId: type.id,
        name,
        attributes: { grade: 'a' },
        variants: [{ sku, basePrice: 25000 }],
      })
      .expect(201);
  }
  const query = {
    q: 'ca phe',
    productTypeId: type.id,
    attributeKey: 'grade',
    attributeValue: 'a',
    limit: 1,
  };
  const first = await request(server).get(products).query(query).expect(200);
  const firstPage = productPageSchema.parse(first.body);
  expect(firstPage.items.map(({ name }) => name)).toEqual(['Cà phê đá']);
  const bySku = await request(server)
    .get(products)
    .query({ ...query, q: 'ca-phe-1' })
    .expect(200);
  expect(productPageSchema.parse(bySku.body).items.map(({ name }) => name)).toEqual(['Bánh mì']);
});

it('writes option links and current variant selections together and checks permission', async () => {
  const { server } = await startCatalog();
  const type = await createCoffeeType(server);
  const group = await createSizeGroup(server);
  const response = await request(server)
    .post(products)
    .send({
      productTypeId: type.id,
      name: 'Cà phê',
      attributes: { grade: 'a' },
      variants: [{ sku: 'CF-1', basePrice: 25000 }],
    })
    .expect(201);
  const created = productSchema.parse(response.body);
  const path = `${products}/${created.id}/options`;
  const variants = created.variants.map(({ id }) => ({
    id,
    optionValues: { [group.id]: group.values[0]?.id },
  }));
  const body = { optionGroupIds: [group.id], variants };
  await request(server).put(path).set('x-test-role', CASHIER).send(body).expect(403);
  await request(server).put(path).set('x-test-org', ORG_B).send(body).expect(404);
  await request(server)
    .put(path)
    .send({ ...body, variants: variants.map(({ id }) => ({ id, optionValues: {} })) })
    .expect(400);
  const saved = await request(server).put(path).send(body).expect(200);
  expect(productSchema.parse(saved.body)).toMatchObject({ optionGroupIds: [group.id], variants });
  await request(server)
    .put(path)
    .send({
      optionGroupIds: [],
      variants: variants.map(({ id }) => ({ id, optionValues: {} })),
    })
    .expect(200);
  const read = await request(server).get(`${products}/${created.id}`).expect(200);
  expect(productSchema.parse(read.body)).toMatchObject({
    optionGroupIds: [],
    variants: [{ optionValues: {} }],
  });
});
