import { describe, expect, it } from 'vitest';

import { lineTax, taxTotals } from './tax';

describe('lineTax', () => {
  it('when prices include tax then the tax is the part inside the amount', () => {
    expect(lineTax({ amount: 108000, taxRateBps: 800 }, true)).toBe(8000);
    expect(lineTax({ amount: 110000, taxRateBps: 1000 }, true)).toBe(10000);
  });

  it('when tax is added on top then it is the rate of the amount', () => {
    expect(lineTax({ amount: 100000, taxRateBps: 800 }, false)).toBe(8000);
  });

  it('when the tax has a half unit then it rounds half up', () => {
    // 25 × 10% = 2.5 → 3; 35 × 8% / 1.08 = 2.592... → 3
    expect(lineTax({ amount: 25, taxRateBps: 1000 }, false)).toBe(3);
    expect(lineTax({ amount: 35, taxRateBps: 800 }, true)).toBe(3);
  });

  it('when the rate is zero then there is no tax', () => {
    expect(lineTax({ amount: 45000, taxRateBps: 0 }, true)).toBe(0);
  });

  it('when the rate or amount is out of range then it throws', () => {
    expect(() => lineTax({ amount: 1000, taxRateBps: 10001 }, true)).toThrow(RangeError);
    expect(() => lineTax({ amount: -1, taxRateBps: 800 }, true)).toThrow(RangeError);
  });
});

describe('taxTotals', () => {
  const lines = [
    { amount: 29000, taxRateBps: 800 },
    { amount: 45000, taxRateBps: 1000 },
  ];

  it('when prices include tax then the total is the subtotal', () => {
    expect(taxTotals(lines, true)).toEqual({
      subtotal: 74000,
      taxTotal: 2148 + 4091,
      total: 74000,
    });
  });

  it('when tax is added on top then the total adds the per-line taxes', () => {
    expect(taxTotals(lines, false)).toEqual({
      subtotal: 74000,
      taxTotal: 2320 + 4500,
      total: 80820,
    });
  });

  it('when there are no lines then everything is zero', () => {
    expect(taxTotals([], false)).toEqual({ subtotal: 0, taxTotal: 0, total: 0 });
  });
});
