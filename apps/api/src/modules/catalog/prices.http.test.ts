import {
  priceBookPageSchema,
  priceBookSchema,
  priceBookDetailSchema,
  productSchema,
} from '@shopflow/contracts';
import request from 'supertest';
import { assert, describe, it } from 'vitest';

import { startCatalog, CASHIER, ORG_B } from './testing/catalog-fixtures';
import { createCoffeeType } from './testing/catalog-seed';
import { TEST_BRANCH } from './testing/memory-price-store';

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
    await api
      .get(books)
      .query({ limit: 1, cursor: id })
      .expect(200, { items: [second.body], nextCursor: null });
  });
});
