import { assertMoney, sumMoney, type Money } from './money';

/** Tax rates are basis points: 800 = 8%, 10000 = 100%. */
export const BASIS_POINTS = 10_000;

export type TaxLine = { amount: Money; taxRateBps: number };
export type TaxTotals = { subtotal: Money; taxTotal: Money; total: Money };

/** `numerator / denominator` rounded half up, for non-negative integers, without float error. */
function divideHalfUp(numerator: number, denominator: number): number {
  return assertMoney(Math.floor((2 * numerator + denominator) / (2 * denominator)));
}

function checkedProduct(amount: Money, taxRateBps: number): number {
  if (!Number.isSafeInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > BASIS_POINTS) {
    throw new RangeError(`Tax rate must be 0..${String(BASIS_POINTS)} basis points`);
  }
  if (assertMoney(amount) < 0) {
    throw new RangeError('A taxed amount cannot be negative');
  }
  return assertMoney(amount * taxRateBps);
}

/**
 * Tax of one line, rounded half up per line.
 * - `pricesIncludeTax`: the amount already contains the tax: tax = amount × r / (1 + r).
 * - otherwise the tax is added on top: tax = amount × r.
 */
export function lineTax(line: TaxLine, pricesIncludeTax: boolean): Money {
  const product = checkedProduct(line.amount, line.taxRateBps);
  return pricesIncludeTax
    ? divideHalfUp(product, BASIS_POINTS + line.taxRateBps)
    : divideHalfUp(product, BASIS_POINTS);
}

/**
 * Totals of an order. The tax is the sum of per-line taxes (each rounded), so a receipt that
 * lists the tax per line adds up to the same total.
 */
export function taxTotals(lines: readonly TaxLine[], pricesIncludeTax: boolean): TaxTotals {
  const subtotal = sumMoney(lines.map((line) => line.amount));
  const taxTotal = sumMoney(lines.map((line) => lineTax(line, pricesIncludeTax)));
  return { subtotal, taxTotal, total: pricesIncludeTax ? subtotal : subtotal + taxTotal };
}
