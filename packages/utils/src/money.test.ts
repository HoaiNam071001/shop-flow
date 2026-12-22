import { describe, expect, it } from 'vitest';

import {
  formatMoney,
  InvalidMoneyError,
  multiplyMoney,
  percentOf,
  roundToUnit,
  sumMoney,
} from './money';

describe('formatMoney', () => {
  it('uses dot thousand separators and the đ suffix', () => {
    expect(formatMoney(147000)).toBe('147.000 đ');
    expect(formatMoney(0)).toBe('0 đ');
  });

  it('rejects non-integer amounts', () => {
    expect(() => formatMoney(1.5)).toThrow(InvalidMoneyError);
  });
});

describe('sumMoney', () => {
  it('adds integer amounts', () => {
    expect(sumMoney([35000, 45000, 32000])).toBe(112000);
  });

  it('returns 0 for an empty list', () => {
    expect(sumMoney([])).toBe(0);
  });
});

describe('multiplyMoney', () => {
  it('multiplies a unit price by an integer quantity', () => {
    expect(multiplyMoney(35000, 2)).toBe(70000);
  });

  it('rejects a fractional quantity', () => {
    expect(() => multiplyMoney(35000, 1.5)).toThrow(InvalidMoneyError);
  });
});

describe('percentOf', () => {
  it('rounds half up by default', () => {
    expect(percentOf(12345, 10)).toBe(1235);
  });

  it('supports rounding down and up', () => {
    expect(percentOf(12345, 10, 'down')).toBe(1234);
    expect(percentOf(12341, 10, 'up')).toBe(1235);
  });

  it('always returns an integer', () => {
    expect(Number.isInteger(percentOf(99999, 7))).toBe(true);
  });
});

describe('roundToUnit', () => {
  it('when rounding to the nearest 500 then 52.340 becomes 52.500 and 52.240 becomes 52.000', () => {
    expect(roundToUnit(52_340, 500, 'half-up')).toBe(52_500);
    expect(roundToUnit(52_240, 500, 'half-up')).toBe(52_000);
  });

  it('when rounding down or up to 1.000 then it drops or adds the rest', () => {
    expect(roundToUnit(52_680, 1000, 'down')).toBe(52_000);
    expect(roundToUnit(52_080, 1000, 'up')).toBe(53_000);
  });

  it('when the unit is 0 then the amount stays as is', () => {
    expect(roundToUnit(52_340, 0, 'half-up')).toBe(52_340);
  });
});
