import {
  ERROR_CODES,
  errorResponseSchema,
  productPageSchema,
  productSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { assert, describe, expect, it } from 'vitest';

import {
  BRANCH_MANAGER,
  CLOSED_BRANCH,
  FOREIGN_BRANCH,
  OTHER_BRANCH,
  startCatalog,
} from './testing/catalog-fixtures';
import { createCoffeeType } from './testing/catalog-seed';
import { TEST_BRANCH } from './testing/memory-price-store';
import { nextTestId } from './testing/test-ids';

const PRODUCTS = '/catalog/products';

async function setup() {
  const { server, branches } = await startCatalog();
  const type = await createCoffeeType(server);
  const api = request(server);
  const body = (sku: string) => ({
    productTypeId: type.id,
    name: sku,
    attributes: { grade: 'a' },
    variants: [{ sku, basePrice: 25000 }],
  });
  return { api, type, body, branches };
}

const all = { mode: 'all', branchIds: [] };
const onlyLocal = { mode: 'only', branchIds: [TEST_BRANCH] };
const onlyOther = { mode: 'only', branchIds: [OTHER_BRANCH] };
const exceptLocal = { mode: 'except', branchIds: [TEST_BRANCH] };

describe('product sale scope payload', () => {
  it('defaults to all on create and returns scope on get and list', async () => {
    const { api, body } = await setup();
    const response = await api.post(PRODUCTS).send(body('ALL')).expect(201);
    expect(response.body).toMatchObject({ scope: all });
    const { id } = productSchema.parse(response.body);
    const read = await api.get(`${PRODUCTS}/${id}`).expect(200);
    expect(productSchema.parse(read.body).scope).toEqual(all);
    const list = await api.get(PRODUCTS).expect(200);
    expect(productPageSchema.parse(list.body).items).toMatchObject([{ id, scope: all }]);
  });

  it.each([
    [onlyLocal, exceptLocal],
    [exceptLocal, onlyLocal],
  ])('creates scope %j and replaces it with %j', async (scope, replacement) => {
    const { api, body } = await setup();
    const created = await api
      .post(PRODUCTS)
      .send({ ...body('SCOPED'), scope })
      .expect(201);
    const product = productSchema.parse(created.body);
    expect(product).toMatchObject({ status: 'draft', scope });
    const path = `${PRODUCTS}/${product.id}`;
    const changed = await api.patch(path).send({ scope: replacement }).expect(200);
    expect(productSchema.parse(changed.body).scope).toEqual(replacement);
    const cleared = await api.patch(path).send({ scope: all }).expect(200);
    expect(productSchema.parse(cleared.body).scope).toEqual(all);
  });

  it.each([
    { mode: 'only', branchIds: [] },
    { mode: 'except', branchIds: [] },
    { mode: 'only', branchIds: [TEST_BRANCH, TEST_BRANCH] },
    { mode: 'all', branchIds: [TEST_BRANCH] },
  ])('rejects malformed scope %j', async (scope) => {
    const { api, body } = await setup();
    const result = await api
      .post(PRODUCTS)
      .send({ ...body('INVALID'), scope })
      .expect(400);
    expect(errorResponseSchema.parse(result.body).error.code).toBe(ERROR_CODES.VALIDATION_FAILED);
  });
});

describe('branches in a product sale scope', () => {
  it.each([FOREIGN_BRANCH, CLOSED_BRANCH, nextTestId()])(
    'rejects unavailable branch %s',
    async (branchId) => {
      const { api, body } = await setup();
      const scope = { mode: 'only', branchIds: [branchId] };
      const denied = await api
        .post(PRODUCTS)
        .send({ ...body('INVALID'), scope })
        .expect(404);
      expect(errorResponseSchema.parse(denied.body).error.code).toBe(
        ERROR_CODES.PRODUCT_SCOPE_BRANCH_INVALID,
      );
      const created = await api.post(PRODUCTS).send(body('ALL')).expect(201);
      const { id, name } = productSchema.parse(created.body);
      const path = `${PRODUCTS}/${id}`;
      await api.patch(path).send({ scope, name: 'Changed' }).expect(404);
      const read = await api.get(path).expect(200);
      expect(productSchema.parse(read.body)).toMatchObject({ name, scope: all });
    },
  );

  it('retains a listed branch that stopped, allows removal, and refuses re-adding it', async () => {
    const { api, body, branches } = await setup();
    const created = await api
      .post(PRODUCTS)
      .send({ ...body('SCOPED'), scope: onlyLocal })
      .expect(201);
    const path = `${PRODUCTS}/${productSchema.parse(created.body).id}`;
    const branch = branches.find(({ id }) => id === TEST_BRANCH);
    assert(branch);
    branch.isActive = false;
    const kept = await api.patch(path).send({ scope: exceptLocal }).expect(200);
    expect(productSchema.parse(kept.body).scope).toEqual(exceptLocal);
    await api.patch(path).send({ scope: all }).expect(200);
    await api.patch(path).send({ scope: onlyLocal }).expect(404);
  });
});

describe('permissions for product sale scope', () => {
  it('requires a branch manager to cover both old and new scope on a change', async () => {
    const { api, body } = await setup();
    const role = ['x-test-role', BRANCH_MANAGER] as const;
    await api
      .post(PRODUCTS)
      .set(...role)
      .send(body('DEFAULT'))
      .expect(404);
    const shared = await api.post(PRODUCTS).send(body('SHARED')).expect(201);
    const local = await api
      .post(PRODUCTS)
      .set(...role)
      .send({ ...body('LOCAL'), scope: onlyLocal })
      .expect(201);
    expect(productSchema.parse(local.body).scope).toEqual(onlyLocal);
    const path = (response: unknown) => `${PRODUCTS}/${productSchema.parse(response).id}`;
    await api
      .patch(path(shared.body))
      .set(...role)
      .send({ scope: onlyLocal })
      .expect(404);
    for (const scope of [all, onlyOther, exceptLocal]) {
      await api
        .post(PRODUCTS)
        .set(...role)
        .send({ ...body('DENIED'), scope })
        .expect(404);
      await api
        .patch(path(local.body))
        .set(...role)
        .send({ scope })
        .expect(404);
    }
    await api
      .patch(path(local.body))
      .set(...role)
      .send({ scope: onlyLocal })
      .expect(200);
    await api
      .patch(path(shared.body))
      .set(...role)
      .send({ name: 'Edited' })
      .expect(200);
  });
});

describe('permissions for reading the sale catalog', () => {
  it('requires access to the requested branch', async () => {
    const { api } = await setup();
    const role = ['x-test-role', BRANCH_MANAGER] as const;
    await api
      .get(PRODUCTS)
      .set(...role)
      .query({ branchId: TEST_BRANCH })
      .expect(200);
    await api
      .get(PRODUCTS)
      .set(...role)
      .query({ branchId: OTHER_BRANCH })
      .expect(404);
    const foreign = await api.get(PRODUCTS).query({ branchId: FOREIGN_BRANCH }).expect(404);
    expect(errorResponseSchema.parse(foreign.body).error.code).toBe(ERROR_CODES.NOT_FOUND);
    await api.get(PRODUCTS).query({ branchId: 'invalid' }).expect(400);
  });
});

describe('catalog filtered by sale branch', () => {
  it('applies all three modes before cursor pagination and keeps the attribute filter', async () => {
    const { api, type, body } = await setup();
    const ids: string[] = [];
    for (const scope of [all, onlyLocal, exceptLocal]) {
      const created = await api
        .post(PRODUCTS)
        .send({ ...body(`SKU-${String(ids.length)}`), scope })
        .expect(201);
      const { id } = productSchema.parse(created.body);
      ids.push(id);
      await api.patch(`${PRODUCTS}/${id}`).send({ status: 'active' }).expect(200);
    }
    await api.post(PRODUCTS).send(body('DRAFT')).expect(201);
    const [shared, local, excluded] = ids;
    const query = {
      branchId: TEST_BRANCH,
      productTypeId: type.id,
      attributeKey: 'grade',
      attributeValue: 'a',
      limit: 1,
    };
    const first = productPageSchema.parse((await api.get(PRODUCTS).query(query).expect(200)).body);
    expect(first.items.map(({ id }) => id)).toEqual([shared]);
    expect(first.nextCursor).toBe(shared);
    const next = await api
      .get(PRODUCTS)
      .query({ ...query, cursor: first.nextCursor })
      .expect(200);
    expect(productPageSchema.parse(next.body)).toMatchObject({
      items: [{ id: local }],
      nextCursor: null,
    });
    const other = await api.get(PRODUCTS).query({ branchId: OTHER_BRANCH }).expect(200);
    expect(productPageSchema.parse(other.body).items.map(({ id }) => id)).toEqual([
      shared,
      excluded,
    ]);
  });
});
