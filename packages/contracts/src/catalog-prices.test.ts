import { describe, it, expect } from 'vitest';

import { priceSimulationQuerySchema } from './catalog-price-simulation';
import {
  PRICE_BATCH_MAX,
  PRICE_BOOK_NAME_MAX_LENGTH,
  createPriceBookSchema,
  priceBookListQuerySchema,
  priceVariantQuerySchema,
  priceSkuQuerySchema,
  priceDraftSchema,
  priceDraftCreateSchema,
  resolvePrice,
  upsertPriceItemsSchema,
} from './catalog-prices';
const branch = '0198a000-0000-7000-8000-000000000001';
const now = new Date('2026-01-01T00:00:00Z');
const common = { ...createPriceBookSchema.parse({ name: 'Chung' }), id: 'a', price: 10 };
const local = { ...common, id: 'b', branchId: branch, price: 0 };
describe('resolvePrice', () => {
  it('prefers priority then branch and includes start', () => {
    expect(
      resolvePrice(20, [common, { ...local, validFrom: now.toISOString() }], branch, now),
    ).toEqual({ price: 0, priceBookId: 'b' });
    expect(resolvePrice(20, [local, { ...common, priority: 1 }], branch, now)).toEqual({
      price: 10,
      priceBookId: 'a',
    });
  });
  it('excludes expired, future, inactive and unrelated books', () => {
    expect(
      resolvePrice(
        20,
        [
          { ...local, isActive: false },
          { ...common, validTo: now.toISOString() },
          { ...common, validFrom: '2027-01-01T00:00:00Z' },
          { ...local, branchId: 'other' },
        ],
        branch,
        now,
      ),
    ).toEqual({ price: 20, priceBookId: null });
  });
});
describe('price inputs', () => {
  it.each([
    { priority: 1001 },
    { priority: 0.5 },
    { extra: true },
    { validFrom: now.toISOString(), validTo: now.toISOString() },
  ])('rejects invalid book %o', (extra) => {
    expect(createPriceBookSchema.safeParse({ name: 'Test', ...extra }).success).toBe(false);
  });
  it('rejects duplicates and invalid amounts', () => {
    const item = { variantId: branch, price: 0 };
    for (const batch of [[item, item], [{ ...item, price: -1 }], [{ ...item, price: 1.5 }]]) {
      expect(upsertPriceItemsSchema.safeParse(batch).success).toBe(false);
    }
  });
});

describe('A15 list and writes', () => {
  it('when a list query is parsed then supports common scope and discrete statuses', () => {
    expect(
      priceBookListQuerySchema.parse({
        q: ' Sáng ',
        branchId: 'common',
        status: 'off',
        limit: '1',
      }),
    ).toMatchObject({ q: 'Sáng', branchId: 'common', status: 'off', limit: 1 });
    expect(priceBookListQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(priceBookListQuerySchema.safeParse({ status: 'unknown' }).success).toBe(false);
    expect(priceVariantQuerySchema.safeParse({ arbitrary: true }).success).toBe(false);
  });
  it('when creating and searching for a book then supports the full A15 name length', () => {
    const name = 'A'.repeat(PRICE_BOOK_NAME_MAX_LENGTH);
    expect(createPriceBookSchema.safeParse({ name }).success).toBe(true);
    expect(priceBookListQuerySchema.safeParse({ q: name }).success).toBe(true);
    expect(createPriceBookSchema.safeParse({ name: name + 'A' }).success).toBe(false);
  });
  it('when a SKU batch is parsed then caps rows and rejects malformed SKUs', () => {
    expect(priceSkuQuerySchema.safeParse({ skus: ['CF-S'] }).success).toBe(true);
    expect(priceSkuQuerySchema.safeParse({ skus: ['CF S'] }).success).toBe(false);
    expect(
      priceSkuQuerySchema.safeParse({
        skus: Array.from({ length: PRICE_BATCH_MAX + 1 }, () => 'CF'),
      }).success,
    ).toBe(false);
  });
  it('when a draft is parsed then rejects conflicting edits and strict body violations', () => {
    const draft = {
      book: { name: 'Test' },
      upserts: [{ variantId: branch, price: 0 }],
      removed: [],
    };
    expect(priceDraftCreateSchema.safeParse(draft).success).toBe(true);
    expect(priceDraftSchema.safeParse({ ...draft, removed: [branch] }).success).toBe(false);
    expect(priceDraftSchema.safeParse({ ...draft, extra: true }).success).toBe(false);
  });
  it('when simulating then requires an offset and a branch UUID', () => {
    expect(
      priceSimulationQuerySchema.safeParse({ branchId: branch, at: now.toISOString() }).success,
    ).toBe(true);
    expect(
      priceSimulationQuerySchema.safeParse({ branchId: branch, at: '2026-01-01T00:00:00' }).success,
    ).toBe(false);
    expect(
      priceSimulationQuerySchema.safeParse({ branchId: 'all', at: now.toISOString() }).success,
    ).toBe(false);
  });
});
