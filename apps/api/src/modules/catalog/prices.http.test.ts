import {
  priceBookPageSchema,
  priceBookSchema,
  priceBookDetailSchema,
  productSchema,
  priceSkuResultSchema,
  priceVariantPageSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { assert, describe, it } from 'vitest';

import {
  startCatalog,
  BRANCH_MANAGER,
  CASHIER,
  ORG_B,
  OTHER_BRANCH,
} from './testing/catalog-fixtures';
import { createCoffeeType } from './testing/catalog-seed';
import { TEST_BRANCH } from './testing/memory-price-store';
import { seedPriceVariant } from './testing/price-fixtures';

const books = '/catalog/price-books';
const input = { name: 'Giá sáng', branchId: TEST_BRANCH };
async function setup() {
  const { server } = await startCatalog();
  const api = request(server);
  const result = await api.post(books).send(input).expect(201);
  const { id } = priceBookSchema.parse(result.body);
  const path = books + '/' + id;
  return { api, path, id, server };
}
describe('price books', () => {
  it('applies replacements and restores base price after deletion', async () => {
    const { api, path, id, server } = await setup();
    const type = await createCoffeeType(server);
    const product = await api
      .post('/catalog/products')
      .send({
        name: 'Cà phê',
        attributes: { grade: 'a' },
        productTypeId: type.id,
        variants: [{ sku: 'CF', basePrice: 25000 }],
      })
      .expect(201);
    const [variant] = productSchema.parse(product.body).variants;
    assert(variant);
    const variantId = variant.id;
    const url = '/catalog/variants/' + variantId + '/price';
    const items = path + '/items';
    for (const price of [12000, 0]) {
      await api.put(items).send([{ variantId, price }]).expect(204);
      await api
        .get(url)
        .set('x-test-role', CASHIER)
        .query({ branchId: TEST_BRANCH })
        .expect(200, { price, priceBookId: id });
    }
    await api.delete(items + '/' + variantId).expect(204);
    await api
      .get(url)
      .query({ branchId: TEST_BRANCH })
      .expect(200, { price: 25000, priceBookId: null });
  });
  it('checks access and rejects the entire batch on unknown variant', async () => {
    const { api, path } = await setup();
    await api.get(path).set('x-test-org', ORG_B).expect(404);
    await api.post(books).set('x-test-org', ORG_B).send(input).expect(404);
    await api.patch(path).set('x-test-role', CASHIER).send({ priority: 1 }).expect(403);
    await api
      .put(path + '/items')
      .send([{ variantId: ORG_B, price: 1 }])
      .expect(404);
    const result = await api.get(path).expect(200);
    assert.deepEqual(priceBookDetailSchema.parse(result.body).items, []);
  });
  it('checks merged dates and paginates books', async () => {
    const { api, path, id } = await setup();
    const date = '2026-01-01T00:00:00Z';
    await api.patch(path).send({ validFrom: date }).expect(200);
    await api.patch(path).send({ validTo: date }).expect(400);
    const second = await api.post(books).send({ name: 'Chung' }).expect(201);
    const first = await api.get(books).query({ limit: 1 }).expect(200);
    assert.equal(priceBookPageSchema.parse(first.body).nextCursor, id);
    const next = await api.get(books).query({ limit: 1, cursor: id }).expect(200);
    const page = priceBookPageSchema.parse(next.body);
    assert.deepEqual(page.items, [
      {
        ...priceBookSchema.parse(second.body),
        status: 'active',
        itemCount: 0,
        conflict: null,
      },
    ]);
    assert.equal(page.nextCursor, null);
    assert.equal(page.total, 2);
  });
});

describe('price book administration', () => {
  it('when filtered then returns scoped results with counts and flags overlapping priorities', async () => {
    const { api, id, path, server } = await setup();
    const { variant } = await seedPriceVariant(server);
    const line = { variantId: variant.id, price: 12000 };
    await api
      .put(path + '/items')
      .send([line])
      .expect(204);
    const other = await api
      .post(books)
      .send({ ...input, name: 'Giá sáng thứ hai' })
      .expect(201);
    const otherId = priceBookSchema.parse(other.body).id;
    await api
      .put(books + '/' + otherId + '/items')
      .send([line])
      .expect(204);
    await api
      .post(books)
      .send({ ...input, branchId: OTHER_BRANCH })
      .expect(201);
    await api
      .post(books)
      .send({ ...input, branchId: null })
      .expect(201);
    const response = await api
      .get(books)
      .set('x-test-role', BRANCH_MANAGER)
      .query({ q: 'GIA SANG', branchId: TEST_BRANCH, status: 'active', limit: 1 })
      .expect(200);
    const page = priceBookPageSchema.parse(response.body);
    assert.equal(page.nextCursor, id);
    assert.equal(page.total, 2);
    assert.deepInclude(page.items[0], {
      id,
      itemCount: 1,
      conflict: { id: otherId, name: 'Giá sáng thứ hai', sku: 'CF-S' },
    });
    const scoped = await api.get(books).set('x-test-role', BRANCH_MANAGER).expect(200);
    assert.equal(priceBookPageSchema.parse(scoped.body).total, 3);
    await api.get(books).query({ status: 'unknown' }).expect(400);
  });

  it('when effectivity changes then statuses use the server clock', async () => {
    const { api, path, id } = await setup();
    const past = '2000-01-01T00:00:00Z';
    const future = '2100-01-01T00:00:00Z';
    const cases = [
      { status: 'upcoming', fields: { validFrom: future } },
      { status: 'expired', fields: { validFrom: null, validTo: past } },
      { status: 'off', fields: { isActive: false } },
    ];
    for (const { status, fields } of cases) {
      await api.patch(path).send(fields).expect(200);
      const result = await api.get(books).query({ status }).expect(200);
      assert.deepEqual(
        priceBookPageSchema.parse(result.body).items.map((row) => row.id),
        [id],
      );
    }
  });

  it('when searching variants then returns labels, pages by category and reports missing SKUs', async () => {
    const { api, path, server } = await setup();
    const { variant, categoryId } = await seedPriceVariant(server);
    const expected = {
      variantId: variant.id,
      sku: 'CF-S',
      productName: 'Cà phê',
      optionLabel: 'S',
      basePrice: 25000,
    };
    const first = await api
      .get(books + '/variants')
      .query({ q: 'CA PHE', categoryId, limit: 1 })
      .expect(200);
    assert.deepEqual(priceVariantPageSchema.parse(first.body), {
      items: [expected],
      nextCursor: null,
    });
    const after = await api
      .get(books + '/variants')
      .query({ q: 'CF-S', cursor: variant.id })
      .expect(200);
    assert.deepEqual(priceVariantPageSchema.parse(after.body).items, []);
    const skus = { skus: ['cf-s', 'MISSING'] };
    const resolved = await api
      .post(books + '/resolve-skus')
      .send(skus)
      .expect(200);
    assert.deepEqual(priceSkuResultSchema.parse(resolved.body), {
      items: [{ ...expected, requestedSku: 'cf-s' }],
      missing: ['MISSING'],
    });
    await api
      .post(books + '/resolve-skus')
      .set('x-test-role', CASHIER)
      .send(skus)
      .expect(403);
    const foreign = await api
      .post(books + '/resolve-skus')
      .set('x-test-org', ORG_B)
      .send(skus)
      .expect(200);
    assert.deepEqual(priceSkuResultSchema.parse(foreign.body).items, []);
    const line = { variantId: variant.id, price: 1000 };
    await api
      .put(path + '/items')
      .send([line])
      .expect(204);
    const detail = await api.get(path).expect(200);
    assert.deepEqual(priceBookDetailSchema.parse(detail.body).items, [
      { ...expected, price: 1000 },
    ]);
  });

  it('when saving a draft then writes the book and item changes together within write scope', async () => {
    const { api, server } = await setup();
    const { variant } = await seedPriceVariant(server);
    const draft = { book: input, upserts: [{ variantId: variant.id, price: 1500 }], removed: [] };
    const result = await api
      .post(books + '/draft')
      .set('x-test-role', BRANCH_MANAGER)
      .send(draft)
      .expect(201);
    const id = priceBookSchema.parse(result.body).id;
    const path = books + '/' + id;
    const invalid = {
      ...draft,
      book: { ...input, name: 'Không ghi' },
      upserts: [{ variantId: ORG_B, price: 1 }],
    };
    await api
      .put(path + '/draft')
      .send(invalid)
      .expect(404);
    const unchanged = priceBookDetailSchema.parse((await api.get(path).expect(200)).body);
    assert.equal(unchanged.name, input.name);
    assert.equal(unchanged.items[0]?.price, 1500);
    await api
      .put(path + '/draft')
      .set('x-test-role', BRANCH_MANAGER)
      .send({ ...draft, book: { ...input, branchId: null } })
      .expect(404);
    await api
      .put(path + '/draft')
      .send({ book: { ...input, name: 'Đã đổi' }, upserts: [], removed: [variant.id] })
      .expect(200);
    const saved = priceBookDetailSchema.parse((await api.get(path).expect(200)).body);
    assert.equal(saved.name, 'Đã đổi');
    assert.deepEqual(saved.items, []);
  });
});
