import { describe, expect, it } from 'vitest';

import { businessDay, orderCode } from './order-code';
import { orderTotals, priceLine } from './order-lines';

describe('priceLine', () => {
  it('when a line has modifiers then they are added to each unit before the quantity', () => {
    const line = {
      unitPrice: 39000,
      quantity: 2,
      taxRateBps: 800,
      modifiers: [{ modifierId: 'm', name: 'Trân châu', priceDelta: 5000 }],
    };

    expect(priceLine(line, true)).toEqual({ lineTotal: 88000, taxAmount: 6519 });
    expect(priceLine(line, false)).toEqual({ lineTotal: 88000, taxAmount: 7040 });
  });
});

describe('orderTotals', () => {
  it('when a line is voided then it is left out of the totals', () => {
    const items = [
      { lineTotal: 29000, taxRateBps: 0, status: 'sent' as const },
      { lineTotal: 45000, taxRateBps: 0, status: 'voided' as const },
    ];

    expect(orderTotals(items, true)).toEqual({ subtotal: 29000, taxTotal: 0, total: 29000 });
  });
});

describe('order codes', () => {
  it('when it is past midnight in Vietnam but not in UTC then the Vietnamese day is used', () => {
    const at = new Date('2026-12-16T18:30:00Z'); // 01:30 on the 17th in Asia/Ho_Chi_Minh

    expect(businessDay(at, 'Asia/Ho_Chi_Minh')).toBe('20261217');
    expect(businessDay(at, 'UTC')).toBe('20261216');
  });

  it('when the number is small then it is padded to four digits', () => {
    expect(orderCode('HN01', '20261216', 42)).toBe('HN01-20261216-0042');
  });
});
