import { PRICE_MAX, type PriceLine } from '@shopflow/contracts';
import { z } from 'zod';

import { parsePrice, type DraftLine } from './price-lines';

export const bulkForm = z.object({
  method: z.enum(['decrease', 'increase', 'fixed']),
  round: z.enum(['unit', 'thousand']),
  value: z.string(),
});
export type BulkFields = z.infer<typeof bulkForm>;
export type BulkRow = { line: PriceLine; current: number };
type BulkResult =
  { rows: BulkRow[] } | { error: 'prices.priceError' | 'prices.rateError' | 'prices.bulkLimit' };

const WHOLE_DONG = 1n;
const DOUBLE = 2n;
const THOUSAND = 1_000n;
const PERCENT_SCALE = 100n;
const BASIS = 10n;
export const BULK_VALUE_MAX_LENGTH = 40;

type Ratio = { numerator: bigint; denominator: bigint };
function percentage(text: string, decrease: boolean): Ratio | null {
  if (!/^\d+([,.]\d+)?$/.test(text)) {
    return null;
  }
  const [whole = '', fraction = ''] = text.split(/[,.]/);
  const rate = BigInt(whole + fraction);
  const denominator = PERCENT_SCALE * BASIS ** BigInt(fraction.length);
  if (decrease && rate > denominator) {
    return null;
  }
  return { numerator: decrease ? denominator - rate : denominator + rate, denominator };
}

function rounded(value: bigint, denominator: bigint, unit: bigint): bigint {
  const divisor = denominator * unit;
  return ((value * DOUBLE + divisor) / (divisor * DOUBLE)) * unit;
}

function bulkRatio({ method, value }: BulkFields): Ratio | null {
  if (method !== 'fixed') {
    return percentage(value.trim(), method === 'decrease');
  }
  const fixed = parsePrice(value);
  return fixed === null ? null : { numerator: BigInt(fixed), denominator: WHOLE_DONG };
}

export function previewBulk(fields: BulkFields, lines: DraftLine[]): BulkResult {
  const { method, round } = fields;
  const unit = round === 'thousand' ? THOUSAND : WHOLE_DONG;
  const ratio = bulkRatio(fields);
  if (!ratio) {
    return { error: method === 'fixed' ? 'prices.priceError' : 'prices.rateError' };
  }
  const rows: BulkRow[] = [];
  for (const { value: raw, ...variant } of lines) {
    const current = parsePrice(raw);
    if (current === null) {
      return { error: 'prices.bulkLimit' };
    }
    const multiplier = method === 'fixed' ? WHOLE_DONG : BigInt(current);
    const price = rounded(multiplier * ratio.numerator, ratio.denominator, unit);
    if (price > BigInt(PRICE_MAX)) {
      return { error: 'prices.bulkLimit' };
    }
    rows.push({ current, line: { ...variant, price: Number(price) } });
  }
  return { rows };
}
