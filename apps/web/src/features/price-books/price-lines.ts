import {
  priceBookItemSchema,
  type PriceLine,
  type PriceDraft,
  type CreatePriceBook,
  type PriceVariant,
} from '@shopflow/contracts';

import { tf } from '@/i18n';

export type DraftLine = PriceVariant & { value: string };

export function parsePrice(source: string): number | null {
  const value = source.trim();
  if (!/^\d+$|^\d{1,3}(\.\d{3})+$/.test(value)) {
    return null;
  }
  const result = priceBookItemSchema.shape.price.safeParse(Number(value.replaceAll('.', '')));
  return result.success ? result.data : null;
}
export function toDraftLine({ price, ...variant }: PriceLine): DraftLine {
  return { ...variant, value: price.toLocaleString('vi-VN') };
}
export function variantLabel({ productName, optionLabel, sku }: PriceVariant): string {
  return tf(optionLabel ? 'prices.variantLabel' : 'prices.variantSimple', {
    name: productName,
    option: optionLabel,
    sku,
  });
}
export function toPriceDraft(
  book: CreatePriceBook,
  initial: PriceLine[],
  lines: DraftLine[],
): PriceDraft | null {
  const previous = new Map(initial.map(({ variantId, price }) => [variantId, price]));
  const upserts: PriceDraft['upserts'] = [];
  for (const { variantId, value } of lines) {
    const price = parsePrice(value);
    if (price === null) {
      return null;
    }
    if (previous.get(variantId) !== price) {
      upserts.push({ variantId, price });
    }
    previous.delete(variantId);
  }
  return { book, upserts, removed: [...previous.keys()] };
}
