import { ATTRIBUTES_PER_TYPE_MAX, productTypePageSchema } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { ADMIN, CASHIER, ORG_B, startCatalog } from './testing/catalog-fixtures';

const DRINK = {
  key: 'drink',
  name: 'Đồ uống',
  attributes: [
    {
      key: 'size',
      label: 'Cỡ',
      dataType: 'enum',
      options: [
        { value: 's', label: 'S' },
        { value: 'm', label: 'M' },
      ],
      required: true,
    },
  ],
};

const pageOf = (body: unknown): ReturnType<typeof productTypePageSchema.parse> =>
  productTypePageSchema.parse(body);

async function created(server: Parameters<typeof request>[0], body: object = DRINK) {
  const response = await request(server).post('/catalog/product-types').send(body);
  expect(response.status).toBe(201);
  return response.body as { id: string; attributes: { id: string }[] };
}

describe('product types', () => {
  it('when a type is created with attributes then it is returned with them in order', async () => {
    const { server } = await startCatalog();

    const type = await created(server);

    expect(type).toMatchObject({ key: 'drink', isActive: true, behaviors: {} });
    expect(type.attributes).toHaveLength(1);
    expect(type.attributes[0]).toMatchObject({ key: 'size', required: true, deprecated: false });
  });

  it('when the key already exists in the organization then it answers 409 CONFLICT', async () => {
    const { server } = await startCatalog();
    await created(server);

    const again = await request(server).post('/catalog/product-types').send(DRINK);

    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ error: { code: 'CONFLICT' } });
  });

  it('when another organization uses the same key then it is allowed', async () => {
    const { server } = await startCatalog();
    await created(server);

    const other = await request(server)
      .post('/catalog/product-types')
      .set('x-test-org', ORG_B)
      .send(DRINK);

    expect(other.status).toBe(201);
  });

  it('when the body is invalid then it answers 400 VALIDATION_FAILED', async () => {
    const { server } = await startCatalog();

    const response = await request(server)
      .post('/catalog/product-types')
      .send({ key: 'Bad Key', name: 'x', extra: true });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });

  it('when the caller cannot manage the catalog then it answers 403', async () => {
    const { server } = await startCatalog();

    const response = await request(server)
      .post('/catalog/product-types')
      .set('x-test-role', CASHIER)
      .send(DRINK);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('when there are more types than the page size then the list pages with a cursor', async () => {
    const { server } = await startCatalog();
    for (const key of ['a', 'b', 'c']) {
      await created(server, { key, name: key });
    }

    const first = await request(server).get('/catalog/product-types?limit=2');
    const second = await request(server).get(
      `/catalog/product-types?limit=2&cursor=${String(pageOf(first.body).nextCursor)}`,
    );

    expect(pageOf(first.body).items).toHaveLength(2);
    expect(pageOf(first.body).nextCursor).not.toBeNull();
    expect(pageOf(second.body).items).toHaveLength(1);
    expect(pageOf(second.body).nextCursor).toBeNull();
  });

  it('when the list is read then another organization sees none of it', async () => {
    const { server } = await startCatalog();
    await created(server);

    const other = await request(server).get('/catalog/product-types').set('x-test-org', ORG_B);

    expect(pageOf(other.body).items).toEqual([]);
  });

  it('when a type is deactivated then the change is kept', async () => {
    const { server } = await startCatalog();
    const type = await created(server);

    const response = await request(server)
      .patch(`/catalog/product-types/${type.id}`)
      .send({ isActive: false, behaviors: { has_recipe: true } });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ isActive: false, behaviors: { has_recipe: true } });
  });

  it('when another organization edits the type then it answers 404 and nothing changes', async () => {
    const { server } = await startCatalog();
    const type = await created(server);

    const response = await request(server)
      .patch(`/catalog/product-types/${type.id}`)
      .set('x-test-org', ORG_B)
      .send({ name: 'Hijacked' });
    const own = await request(server).get('/catalog/product-types');

    expect(response.status).toBe(404);
    expect(pageOf(own.body).items[0]).toMatchObject({ name: 'Đồ uống' });
  });
});

describe('attribute definitions', () => {
  it('when an attribute is added then it is appended and repeating its key answers 409', async () => {
    const { server } = await startCatalog();
    const type = await created(server);
    const attribute = { key: 'origin', label: 'Xuất xứ', dataType: 'string' };

    const added = await request(server)
      .post(`/catalog/product-types/${type.id}/attributes`)
      .send(attribute);
    const again = await request(server)
      .post(`/catalog/product-types/${type.id}/attributes`)
      .send(attribute);

    expect(added.status).toBe(201);
    expect(added.body).toMatchObject({ key: 'origin', sort: 1 });
    expect(again.status).toBe(409);
  });

  it('when the type already has the maximum attributes then adding another answers 409', async () => {
    const { server } = await startCatalog();
    const attributes = Array.from({ length: ATTRIBUTES_PER_TYPE_MAX }, (_, index) => ({
      key: `a${String(index)}`,
      label: 'x',
      dataType: 'string',
    }));
    const type = await created(server, { key: 'big', name: 'Big', attributes });

    const response = await request(server)
      .post(`/catalog/product-types/${type.id}/attributes`)
      .send({ key: 'one_more', label: 'x', dataType: 'string' });

    expect(response.status).toBe(409);
  });

  it('when an attribute is deprecated then the flag is saved and the attribute is kept', async () => {
    const { server } = await startCatalog();
    const type = await created(server);
    const attributeId = type.attributes[0]?.id ?? '';

    const response = await request(server)
      .patch(`/catalog/product-types/${type.id}/attributes/${attributeId}`)
      .send({ deprecated: true });
    const list = await request(server).get('/catalog/product-types');

    expect(response.status).toBe(200);
    expect(pageOf(list.body).items[0]?.attributes).toHaveLength(1);
    expect(pageOf(list.body).items[0]?.attributes[0]).toMatchObject({ deprecated: true });
  });

  it('when the key or type of an attribute is sent in an update then it is refused', async () => {
    const { server } = await startCatalog();
    const type = await created(server);
    const attributeId = type.attributes[0]?.id ?? '';

    const response = await request(server)
      .patch(`/catalog/product-types/${type.id}/attributes/${attributeId}`)
      .send({ key: 'renamed', dataType: 'string' });

    expect(response.status).toBe(400);
  });

  it('when the id in the path is not a uuid then it answers 400', async () => {
    const { server } = await startCatalog();

    const response = await request(server)
      .patch('/catalog/product-types/not-a-uuid')
      .set('x-test-role', ADMIN)
      .send({ name: 'x' });

    expect(response.status).toBe(400);
  });
});
