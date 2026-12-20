import type { Server } from 'node:http';

import { priceBookSchema, priceSimulationSchema, type PriceBook } from '@shopflow/contracts';
import request from 'supertest';
import { assert, it } from 'vitest';

import { startCatalog, BRANCH_MANAGER, OTHER_BRANCH } from './testing/catalog-fixtures';
import { TEST_BRANCH } from './testing/memory-price-store';
import { seedPriceVariant } from './testing/price-fixtures';

const books = '/catalog/price-books';
const input = { name: 'Giá sáng', branchId: TEST_BRANCH };
const SIMULATION_TIME = '2026-12-20T07:00:00Z';
const SIMULATION_END = '2026-12-21T07:00:00Z';
const EXCLUDED = [
  ['inactive', { isActive: false }],
  ['other-branch', { branchId: OTHER_BRANCH }],
  ['not-started', { validFrom: SIMULATION_END }],
  ['expired', { validTo: SIMULATION_TIME }],
  ['lower-priority', { priority: 4 }],
  ['common-scope', { branchId: null }],
  ['higher-id', {}],
] as const;

async function addPriceAt(
  server: Server,
  variantId: string,
  data: Partial<PriceBook>,
): Promise<string> {
  const api = request(server);
  const response = await api
    .post(books)
    .send({ ...input, priority: 5, ...data })
    .expect(201);
  const id = priceBookSchema.parse(response.body).id;
  await api
    .put(books + '/' + id + '/items')
    .send([{ variantId, price: 1234 }])
    .expect(204);
  return id;
}

it('when simulating then shows the selling-rule winner and every visible exclusion reason', async () => {
  const { server } = await startCatalog();
  const api = request(server);
  const { variant } = await seedPriceVariant(server);
  await api.post(books).send(input).expect(201);
  const id = await addPriceAt(server, variant.id, { name: 'Thắng', validFrom: SIMULATION_TIME });
  for (const [reason, fields] of EXCLUDED) {
    await addPriceAt(server, variant.id, { name: reason, ...fields });
  }
  const path = '/catalog/variants/' + variant.id + '/price-simulation';
  const query = { branchId: TEST_BRANCH, at: SIMULATION_TIME };
  const response = await api.get(path).query(query).expect(200);
  const result = priceSimulationSchema.parse(response.body);
  assert.include(result, { price: 1234, priceBookId: id, winnerName: 'Thắng' });
  assert.deepEqual(
    result.items.map(({ reason }) => reason),
    ['no-variant', ...EXCLUDED.map(([reason]) => reason)],
  );
  const scoped = await api.get(path).query(query).set('x-test-role', BRANCH_MANAGER).expect(200);
  assert.notInclude(
    priceSimulationSchema.parse(scoped.body).items.map(({ reason }) => reason),
    'other-branch',
  );
  await api
    .get(path)
    .query({ ...query, branchId: OTHER_BRANCH })
    .set('x-test-role', BRANCH_MANAGER)
    .expect(404);
  const first = priceSimulationSchema.parse(
    (
      await api
        .get(path)
        .query({ ...query, limit: 1 })
        .expect(200)
    ).body,
  );
  assert(first.nextCursor);
  const next = priceSimulationSchema.parse(
    (
      await api
        .get(path)
        .query({ ...query, limit: 1, cursor: first.nextCursor })
        .expect(200)
    ).body,
  );
  assert.equal(next.items[0]?.reason, 'inactive');
});
