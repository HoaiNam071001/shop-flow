import type { Server } from 'node:http';

import { CATEGORY_MAX_DEPTH, ERROR_CODES, categorySchema } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { CASHIER, ORG_B, startCatalog } from './testing/catalog-fixtures';
import { createCoffeeType } from './testing/catalog-seed';

async function category(
  server: Server,
  name: string,
  parentId: string | null = null,
  org?: string,
): Promise<string> {
  const call = request(server).post('/catalog/categories');
  const response = await (org ? call.set('x-test-org', org) : call).send({ name, parentId });
  expect(response.status).toBe(201);
  expect(response.body).toHaveProperty('productCount', 0);
  return categorySchema.parse(response.body).id;
}

async function chain(server: Server, length: number): Promise<string[]> {
  const ids: string[] = [];
  for (let level = 0; level < length; level += 1) {
    ids.push(await category(server, `level ${String(level)}`, ids.at(-1) ?? null));
  }
  return ids;
}

async function addCountedProduct(server: Server, categoryId: string, org?: string): Promise<void> {
  const type = await createCoffeeType(server, org);
  const call = request(server).post('/catalog/products');
  const response = await (org ? call.set('x-test-org', org) : call).send({
    productTypeId: type.id,
    categoryId,
    name: 'Cà phê sữa',
    attributes: { grade: 'a' },
    variants: [{ sku: 'CF-01', basePrice: 25000 }],
  });
  expect(response.status).toBe(201);
}

describe('categories', () => {
  it('when categories are created then the list returns them with their parents', async () => {
    const { server } = await startCatalog();
    const coffee = await category(server, 'Cà phê');
    const iced = await category(server, 'Cà phê đá', coffee);

    const list = await request(server).get('/catalog/categories');

    expect(list.status).toBe(200);
    expect(list.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: coffee, parentId: null }),
        expect.objectContaining({ id: iced, parentId: coffee }),
      ]),
    );
  });

  it('when products belong to categories then counts are direct and scoped to the organization', async () => {
    const { server } = await startCatalog();
    const parent = await category(server, 'Đồ uống');
    const child = await category(server, 'Cà phê', parent);
    const foreign = await category(server, 'Cà phê', null, ORG_B);
    await addCountedProduct(server, child);
    await addCountedProduct(server, foreign, ORG_B);

    const own = await request(server).get('/catalog/categories');
    const other = await request(server).get('/catalog/categories').set('x-test-org', ORG_B);
    const updated = await request(server).patch(`/catalog/categories/${child}`).send({ sort: 1 });

    expect(own.status).toBe(200);
    expect(own.body).toHaveLength(2);
    expect(own.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: parent, productCount: 0 }),
        expect.objectContaining({ id: child, productCount: 1 }),
      ]),
    );
    expect(other.status).toBe(200);
    expect(other.body).toEqual([expect.objectContaining({ id: foreign, productCount: 1 })]);
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ id: child, productCount: 1 });
  });

  it('when a sibling already has the name then the API returns a name conflict', async () => {
    const { server } = await startCatalog();
    await category(server, 'Đồ uống');
    const sibling = await category(server, 'Đồ ăn');

    const response = await request(server)
      .patch(`/catalog/categories/${sibling}`)
      .send({ name: 'Đồ uống' });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: ERROR_CODES.CATEGORY_DUPLICATE_NAME } });
  });

  it('when a cashier reads the categories then it is allowed, but creating one is not', async () => {
    const { server } = await startCatalog();

    const read = await request(server).get('/catalog/categories').set('x-test-role', CASHIER);
    const write = await request(server)
      .post('/catalog/categories')
      .set('x-test-role', CASHIER)
      .send({ name: 'x' });

    expect(read.status).toBe(200);
    expect(write.status).toBe(403);
  });

  it('when the parent belongs to another organization then it answers 404', async () => {
    const { server } = await startCatalog();
    const mine = await category(server, 'Mine');

    const response = await request(server)
      .post('/catalog/categories')
      .set('x-test-org', ORG_B)
      .send({ name: 'Theirs', parentId: mine });

    expect(response.status).toBe(404);
  });

  it('when the tree would get deeper than the limit then it answers 409', async () => {
    const { server } = await startCatalog();
    const ids = await chain(server, CATEGORY_MAX_DEPTH);

    const response = await request(server)
      .post('/catalog/categories')
      .send({ name: 'too deep', parentId: ids.at(-1) });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: ERROR_CODES.CATEGORY_DEPTH_EXCEEDED } });
  });

  it('when a category is moved under its own descendant then it answers 409 and nothing moves', async () => {
    const { server } = await startCatalog();
    const [top, middle, leaf] = await chain(server, 3);

    const response = await request(server)
      .patch(`/catalog/categories/${String(top)}`)
      .send({ parentId: leaf });
    const list = await request(server).get('/catalog/categories');

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: ERROR_CODES.CATEGORY_CYCLE } });
    expect(list.body).toContainEqual(expect.objectContaining({ id: top, parentId: null }));
    expect(list.body).toContainEqual(expect.objectContaining({ id: middle, parentId: top }));
  });

  it('when a category is moved onto itself then it answers 409', async () => {
    const { server } = await startCatalog();
    const only = await category(server, 'Only');

    const response = await request(server)
      .patch(`/catalog/categories/${only}`)
      .send({ parentId: only });

    expect(response.status).toBe(409);
  });

  it('when moving a subtree would exceed the depth limit then it answers 409', async () => {
    const { server } = await startCatalog();
    const long = await chain(server, CATEGORY_MAX_DEPTH - 1);
    const branchTop = await category(server, 'Branch');
    await category(server, 'Branch child', branchTop);

    const response = await request(server)
      .patch(`/catalog/categories/${branchTop}`)
      .send({ parentId: long.at(-1) });

    expect(response.status).toBe(409);
  });

  it('when a category is renamed and moved to the root then the change is kept', async () => {
    const { server } = await startCatalog();
    const parent = await category(server, 'Parent');
    const child = await category(server, 'Child', parent);

    const response = await request(server)
      .patch(`/catalog/categories/${child}`)
      .send({ name: 'Renamed', isActive: false, parentId: null, sort: 3 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: child,
      name: 'Renamed',
      isActive: false,
      parentId: null,
      sort: 3,
    });
  });

  it('when the category belongs to another organization then updating it answers 404', async () => {
    const { server } = await startCatalog();
    const mine = await category(server, 'Mine');

    const response = await request(server)
      .patch(`/catalog/categories/${mine}`)
      .set('x-test-org', ORG_B)
      .send({ name: 'Hijacked' });

    expect(response.status).toBe(404);
  });
});
