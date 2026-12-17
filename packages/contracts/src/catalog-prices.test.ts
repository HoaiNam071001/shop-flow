import { describe, it, expect } from 'vitest';

import { createPriceBookSchema, resolvePrice, upsertPriceItemsSchema } from './catalog-prices';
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
