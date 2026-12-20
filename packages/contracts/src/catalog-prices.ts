import { z } from 'zod';

import { PRODUCT_SEARCH_MAX_LENGTH, SKU_PATTERN } from './catalog-products';
import { nonNegativeMoneySchema } from './money';
import { cursorQuerySchema, pageSchema } from './pagination';

const id = z
  .string()
  .uuid()
  .transform((value) => value.toLowerCase());
const date = z
  .string()
  .datetime({ offset: true })
  .refine((value) => Number.isFinite(Date.parse(value)))
  .nullable();
export const PRICE_BOOK_NAME_MAX_LENGTH = 160;
export const PRICE_MAX = 2_147_483_647;
export const PRICE_PRIORITY_MAX = 1000;
export const PRICE_BATCH_MAX = 500;
const fields = z
  .object({
    name: z.string().trim().min(1).max(PRICE_BOOK_NAME_MAX_LENGTH),
    branchId: id.nullable(),
    validFrom: date,
    validTo: date,
    priority: z.number().int().min(0).max(PRICE_PRIORITY_MAX),
    isActive: z.boolean(),
  })
  .strict();
function ordered({
  validFrom,
  validTo,
}: {
  validFrom?: string | null;
  validTo?: string | null;
}): boolean {
  return !validFrom || !validTo || Date.parse(validFrom) < Date.parse(validTo);
}
export const createPriceBookSchema = fields
  .extend({
    branchId: fields.shape.branchId.default(null),
    validFrom: date.default(null),
    validTo: date.default(null),
    priority: fields.shape.priority.default(0),
    isActive: z.boolean().default(true),
  })
  .refine(ordered, { path: ['validTo'] });
export const updatePriceBookSchema = fields
  .partial()
  .refine((value) => Object.keys(value).length > 0)
  .refine(ordered, { path: ['validTo'] });
export const priceBookSchema = fields.extend({ id }).refine(ordered);
export const priceBookItemSchema = z
  .object({ variantId: id, price: nonNegativeMoneySchema.max(PRICE_MAX) })
  .strict();
export const upsertPriceItemsSchema = z
  .array(priceBookItemSchema)
  .min(1)
  .max(PRICE_BATCH_MAX)
  .refine((items) => new Set(items.map((item) => item.variantId)).size === items.length);
export const PRICE_BOOK_STATUSES = ['active', 'upcoming', 'expired', 'off'] as const;
export const priceBookStatusSchema = z.enum(PRICE_BOOK_STATUSES);
export type PriceBookStatus = z.infer<typeof priceBookStatusSchema>;
export const priceConflictSchema = z.object({
  id,
  name: fields.shape.name,
  sku: z.string(),
});
export const priceBookListRowSchema = fields.extend({
  id,
  itemCount: z.number().int().nonnegative(),
  status: priceBookStatusSchema,
  conflict: priceConflictSchema.nullable(),
});
export const priceBookPageSchema = pageSchema(priceBookListRowSchema).extend({
  total: z.number().int().nonnegative(),
  now: date.unwrap(),
});
export const priceVariantSchema = z.object({
  variantId: id,
  sku: z.string(),
  productName: z.string(),
  optionLabel: z.string(),
  basePrice: nonNegativeMoneySchema.max(PRICE_MAX),
});
export const priceLineSchema = priceVariantSchema.extend({
  price: priceBookItemSchema.shape.price,
});
export const priceBookDetailSchema = fields
  .extend({ id, ...pageSchema(priceLineSchema).shape })
  .refine(ordered);
export const pricePageQuerySchema = cursorQuerySchema.extend({ cursor: id.optional() });
export const COMMON_PRICE_SCOPE = 'common';
export const priceBookListQuerySchema = pricePageQuerySchema.extend({
  q: fields.shape.name.optional(),
  branchId: id.or(z.literal(COMMON_PRICE_SCOPE)).optional(),
  status: priceBookStatusSchema.optional(),
});
export const priceVariantQuerySchema = pricePageQuerySchema.extend({
  q: z.string().trim().min(1).max(PRODUCT_SEARCH_MAX_LENGTH).optional(),
  categoryId: id.optional(),
});
export const priceVariantPageSchema = pageSchema(priceVariantSchema);
export const priceSkuQuerySchema = z
  .object({
    skus: z.array(z.string().regex(SKU_PATTERN)).min(1).max(PRICE_BATCH_MAX),
  })
  .strict();
export const priceSkuResultSchema = z.object({
  items: z.array(priceVariantSchema.extend({ requestedSku: z.string() })),
  missing: z.array(z.string()),
});
export const priceDraftSchema = z
  .object({
    book: createPriceBookSchema,
    upserts: z.array(priceBookItemSchema),
    removed: z.array(id),
  })
  .strict()
  .refine(
    ({ upserts, removed }) => {
      const ids = [...upserts.map((item) => item.variantId), ...removed];
      return ids.length === new Set(ids).size;
    },
    { path: ['upserts'] },
  );
export const priceDraftCreateSchema = priceDraftSchema
  .innerType()
  .extend({ removed: z.tuple([]) })
  .refine(
    ({ upserts }) => new Set(upserts.map(({ variantId }) => variantId)).size === upserts.length,
  );
export type PriceBookListQuery = z.infer<typeof priceBookListQuerySchema>;
export type PriceBookListRow = z.infer<typeof priceBookListRowSchema>;
export type PriceConflict = z.infer<typeof priceConflictSchema>;
export type PriceVariant = z.infer<typeof priceVariantSchema>;
export type PriceLine = z.infer<typeof priceLineSchema>;
export type PriceVariantQuery = z.infer<typeof priceVariantQuerySchema>;
export type PriceVariantPage = z.infer<typeof priceVariantPageSchema>;
export type PriceSkuQuery = z.infer<typeof priceSkuQuerySchema>;
export type PriceSkuResult = z.infer<typeof priceSkuResultSchema>;
export type PriceDraft = z.infer<typeof priceDraftSchema>;
export const priceQuerySchema = z.object({ branchId: id }).strict();
export const resolvedPriceSchema = z.object({
  price: nonNegativeMoneySchema,
  priceBookId: id.nullable(),
});
export type PriceBook = z.infer<typeof priceBookSchema>;
export type CreatePriceBook = z.infer<typeof createPriceBookSchema>;
export type UpdatePriceBook = z.infer<typeof updatePriceBookSchema>;
export type PriceBookItem = z.infer<typeof priceBookItemSchema>;
export type PriceBookPage = z.infer<typeof priceBookPageSchema>;
export type PriceBookDetail = z.infer<typeof priceBookDetailSchema>;
export type PriceQuery = z.infer<typeof priceQuerySchema>;
export type ResolvedPrice = z.infer<typeof resolvedPriceSchema>;
export type VariantPriceBook = PriceBook & { price: number };

export function priceBookStatus(book: PriceBook, now: Date): PriceBookStatus {
  const time = now.getTime();
  if (!book.isActive) {
    return 'off';
  }
  if (book.validFrom && time < Date.parse(book.validFrom)) {
    return 'upcoming';
  }
  if (book.validTo && Date.parse(book.validTo) <= time) {
    return 'expired';
  }
  return 'active';
}

function compareBooks(a: PriceBook, b: PriceBook): number {
  return (
    b.priority - a.priority ||
    Number(b.branchId !== null) - Number(a.branchId !== null) ||
    a.id.localeCompare(b.id)
  );
}

export function resolvePrice(
  basePrice: number,
  books: readonly VariantPriceBook[],
  branchId: string,
  now: Date,
): ResolvedPrice {
  const time = now.getTime();
  const winner = books
    .filter(
      (book) =>
        (book.branchId === null || book.branchId === branchId) &&
        book.isActive &&
        (!book.validFrom || Date.parse(book.validFrom) <= time) &&
        (!book.validTo || time < Date.parse(book.validTo)),
    )
    .sort(compareBooks)[0];
  return { price: winner?.price ?? basePrice, priceBookId: winner?.id ?? null };
}
