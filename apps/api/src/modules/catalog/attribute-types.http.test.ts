import { type Server } from 'node:http';

import { productPageSchema, productSchema, productTypeSchema } from '@shopflow/contracts';
import request from 'supertest';
import { expect, it } from 'vitest';

import { ORG_B, startCatalog } from './testing/catalog-fixtures';

const TYPES = '/catalog/product-types';
const PRODUCTS = '/catalog/products';
const OPTIONS = [
  { value: 'red', label: 'Red' },
  { value: 'blue', label: 'Blue' },
];
const DEFINITIONS = [
  { key: 'note', label: 'Note', dataType: 'text' },
  { key: 'fee', label: 'Fee', dataType: 'money', filterable: true },
  { key: 'colors', label: 'Colors', dataType: 'multiselect', options: OPTIONS, filterable: true },
  { key: 'link', label: 'Link', dataType: 'url', filterable: true },
  { key: 'photo', label: 'Photo', dataType: 'image' },
];
const VALIDATION_ERROR = { error: { code: 'VALIDATION_FAILED' } };
const LINK = `https://example.com/${'a'.repeat(201)}`;
const VALUES = {
  note: 'Chilled',
  fee: 0,
  colors: ['blue', 'red'],
  link: LINK,
  photo: '/demo/item.webp',
};

async function createType(server: Server) {
  const response = await request(server).post(TYPES).send({
    key: 'drink',
    name: 'Drink',
    attributes: DEFINITIONS,
  });
  expect(response.status).toBe(201);
  return productTypeSchema.parse(response.body);
}

function createProduct(server: Server, productTypeId: string, attributes: object, sku = 'CF-01') {
  return request(server)
    .post(PRODUCTS)
    .send({
      productTypeId,
      name: 'Coffee',
      attributes,
      variants: [{ sku, basePrice: 25000 }],
    });
}

it('stores all five new values and trims long text on create and update', async () => {
  const { server } = await startCatalog();
  const { id } = await createType(server);
  const created = await createProduct(server, id, { ...VALUES, note: '  Chilled\n' });
  expect(created.status).toBe(201);
  const product = productSchema.parse(created.body);
  expect(product.attributes).toEqual(VALUES);

  const updated = await request(server)
    .patch(`${PRODUCTS}/${product.id}`)
    .send({ attributes: { ...VALUES, fee: 15, note: ' Hot ' } });
  expect(updated.status).toBe(200);
  expect(productSchema.parse(updated.body).attributes).toEqual({ ...VALUES, fee: 15, note: 'Hot' });
});

it.each([
  { note: ' ' },
  { fee: 0.5 },
  { colors: ['red', 'red'] },
  { link: 'http://example.com' },
  { photo: '//example.com/a' },
])('rejects invalid attribute values %j', async (attributes) => {
  const { server } = await startCatalog();
  const { id } = await createType(server);
  const response = await createProduct(server, id, attributes);
  expect(response.status).toBe(400);
  expect(response.body).toMatchObject(VALIDATION_ERROR);
});

it.each([
  ['fee', '0'],
  ['colors', 'blue'],
  ['link', LINK],
])('filters %s by %s with JSON containment', async (attributeKey, attributeValue) => {
  const { server } = await startCatalog();
  const { id } = await createType(server);
  const first = await createProduct(server, id, VALUES);
  const second = await createProduct(
    server,
    id,
    { fee: 1, colors: ['red'], link: 'https://example.com' },
    'CF-02',
  );
  expect(first.status).toBe(201);
  expect(second.status).toBe(201);
  const page = await request(server)
    .get(PRODUCTS)
    .query({ productTypeId: id, attributeKey, attributeValue });
  expect(page.status).toBe(200);
  expect(productPageSchema.parse(page.body).items.map(({ id }) => id)).toEqual([
    productSchema.parse(first.body).id,
  ]);
});

it.each([
  ['fee', '0.1'],
  ['fee', String(Number.MAX_SAFE_INTEGER + 1)],
  ['colors', 'unknown'],
  ['link', 'http://example.com'],
  ['note', 'Chilled'],
  ['photo', '/demo/item.webp'],
])('rejects filter %s=%s with VALIDATION_FAILED', async (attributeKey, attributeValue) => {
  const { server } = await startCatalog();
  const { id } = await createType(server);
  const response = await request(server)
    .get(PRODUCTS)
    .query({ productTypeId: id, attributeKey, attributeValue });
  expect(response.status).toBe(400);
  expect(response.body).toMatchObject(VALIDATION_ERROR);
});

it.each(['text', 'image'])(
  'rejects making a %s attribute filterable at every write endpoint',
  async (dataType) => {
    const { server } = await startCatalog();
    const definition = { key: 'detail', label: 'Detail', dataType };
    const invalid = { ...definition, filterable: true };
    const create = await request(server)
      .post(TYPES)
      .send({ key: 'another', name: 'Another', attributes: [invalid] });
    const type = await createType(server);
    const path = `${TYPES}/${type.id}/attributes`;
    const add = await request(server).post(path).send(invalid);
    const saved = type.attributes.find((attribute) => attribute.dataType === dataType);
    const patchPath = `${path}/${String(saved?.id)}`;
    const patch = await request(server).patch(patchPath).send({ filterable: true });
    expect(
      await request(server).patch(patchPath).set('x-test-org', ORG_B).send({ filterable: true }),
    ).toHaveProperty('status', 404);
    for (const response of [create, add, patch]) {
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject(VALIDATION_ERROR);
    }
    const updated = await request(server).patch(patchPath).send({ label: 'Revised' });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ label: 'Revised', filterable: false });
  },
);
