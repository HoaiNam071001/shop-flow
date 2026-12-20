import {
  PRICE_BATCH_MAX,
  SKU_PATTERN,
  type PriceLine,
  type PriceSkuResult,
} from '@shopflow/contracts';

import { t, tf } from '@/i18n';

import { parsePrice } from './price-lines';

type SourceLine = { index: number; sku: string; price: number | null; extra: boolean };
type Parsed = { lines: SourceLine[]; messages: string[]; skus: string[] };
export type PasteResult = { lines: PriceLine[]; errors: string[] };

export function parsePaste(text: string): Parsed {
  const source = text
    .split(/\r?\n/)
    .flatMap((line, index) => (line.trim() ? [{ line, index }] : []));
  const messages = [];
  if (source.length > PRICE_BATCH_MAX) {
    messages.push(tf('prices.pasteExceeded', { count: source.length, max: PRICE_BATCH_MAX }));
  }
  if (!source.length) {
    messages.push(t('prices.pasteEmpty'));
  }
  const lines = source.slice(0, PRICE_BATCH_MAX).map(({ line, index }) => {
    const [sku = '', rawPrice = '', ...extra] = line.trim().split(/\s+/);
    return { index, sku, price: parsePrice(rawPrice), extra: extra.length > 0 };
  });
  return {
    lines,
    messages,
    skus: [...new Set(lines.map(({ sku }) => sku).filter((sku) => SKU_PATTERN.test(sku)))],
  };
}

function lineErrors(line: SourceLine, missing: boolean, duplicate: boolean): string[] {
  const { sku, price, extra } = line;
  return [
    ...(missing ? [tf('prices.skuMissing', { sku })] : []),
    ...(duplicate ? [tf('prices.skuDuplicate', { sku })] : []),
    ...(price === null ? [t('prices.priceError')] : []),
    ...(extra ? [t('prices.pasteExtra')] : []),
  ];
}

export function checkPaste(parsed: Parsed, result: PriceSkuResult): PasteResult {
  const bySku = new Map(
    result.items.map(({ requestedSku, ...variant }) => [requestedSku, variant]),
  );
  const seen = new Set<string>();
  const lines: PriceLine[] = [];
  const errors = [...parsed.messages];
  for (const line of parsed.lines) {
    const variant = bySku.get(line.sku);
    const key = variant?.variantId ?? line.sku.toUpperCase();
    const problems = lineErrors(line, !variant, seen.has(key));
    seen.add(key);
    if (problems.length) {
      errors.push(tf('prices.pasteLine', { line: line.index + 1, error: problems.join(' ') }));
    } else if (variant && line.price !== null) {
      lines.push({ ...variant, price: line.price });
    }
  }
  return { lines, errors };
}
