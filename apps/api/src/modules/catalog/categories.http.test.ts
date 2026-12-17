import { CATEGORY_MAX_DEPTH } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { CASHIER, ORG_B, startCatalog } from './testing/catalog-fixtures';

type Server = Parameters<typeof request>[0];

async function category(
  server: Server,
  name: string,
  parentId: string | null = null,
): Promise<string> {
  const response = await request(server).post('/catalog/categories').send({ name, parentId });
  expect(response.status).toBe(201);
  return (response.body as { id: string }).id;
}

async function chain(server: Server, length: number): Promise<string[]> {
  const ids: string[] = [];
  for (let level = 0; level < length; level += 1) {
    ids.push(await category(server, `level ${String(level)}`, ids.at(-1) ?? null));
  }
  return ids;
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
  });

  it('when a category is moved under its own descendant then it answers 409 and nothing moves', async () => {
    const { server } = await startCatalog();
    const [top, middle, leaf] = await chain(server, 3);

    const response = await request(server)
      .patch(`/catalog/categories/${String(top)}`)
      .send({ parentId: leaf });
    const list = await request(server).get('/catalog/categories');

    expect(response.status).toBe(409);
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
