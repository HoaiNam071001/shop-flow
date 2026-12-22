import { MONEY_LOCALE, MONEY_SUFFIX, PERCENT_BASE } from './money.constants';

/**
 * Money is always an integer amount of the smallest currency unit (VND has no minor unit).
 * Never use floats for money: every helper here returns an integer.
 */
export type Money = number;

export type RoundingMode = 'half-up' | 'down' | 'up';

export class InvalidMoneyError extends Error {
  readonly code = 'INVALID_MONEY';

  constructor(value: number) {
    super(`Money must be a safe integer, got ${String(value)}`);
    this.name = 'InvalidMoneyError';
  }
}

export function assertMoney(value: number): Money {
  if (!Number.isSafeInteger(value)) {
    throw new InvalidMoneyError(value);
  }
  return value;
}

function round(value: number, mode: RoundingMode): number {
  switch (mode) {
    case 'half-up':
      return Math.sign(value) * Math.round(Math.abs(value));
    case 'down':
      return Math.trunc(value);
    case 'up':
      return Math.sign(value) * Math.ceil(Math.abs(value));
    default: {
      const exhaustive: never = mode;
      return exhaustive;
    }
  }
}

export function sumMoney(values: readonly Money[]): Money {
  return assertMoney(values.reduce((total, value) => total + assertMoney(value), 0));
}

export function multiplyMoney(unitPrice: Money, quantity: number): Money {
  if (!Number.isSafeInteger(quantity)) {
    throw new InvalidMoneyError(quantity);
  }
  return assertMoney(assertMoney(unitPrice) * quantity);
}

/** Percentage of an amount, rounded to an integer (default: half up). */
export function percentOf(amount: Money, percent: number, mode: RoundingMode = 'half-up'): Money {
  return assertMoney(round((assertMoney(amount) * percent) / PERCENT_BASE, mode));
}

/** Formats an integer amount for display, e.g. 147000 → "147.000 đ". */
export function formatMoney(amount: Money): string {
  return `${assertMoney(amount).toLocaleString(MONEY_LOCALE)} ${MONEY_SUFFIX}`;
}

/**
 * Rounds an amount to a multiple of `unit` (e.g. 500 đ) for the cash a customer pays. A unit of
 * 0 or 1 leaves it as is. The difference is booked on the order, not folded into prices or tax.
 */
export function roundToUnit(amount: Money, unit: number, mode: RoundingMode): Money {
  assertMoney(amount);
  if (unit <= 1) {
    return amount;
  }
  return assertMoney(round(amount / assertMoney(unit), mode) * unit);
}
