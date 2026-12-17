import { z } from 'zod';

import { CATALOG_NAME_MAX_LENGTH } from './catalog';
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
const POSTGRES_INT_MAX = 2_147_483_647;
export const PRICE_PRIORITY_MAX = 1000;
export const PRICE_BATCH_MAX = 500;
const fields = z
  .object({
    name: z.string().trim().min(1).max(CATALOG_NAME_MAX_LENGTH),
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
  .object({ variantId: id, price: nonNegativeMoneySchema.max(POSTGRES_INT_MAX) })
  .strict();
export const upsertPriceItemsSchema = z
  .array(priceBookItemSchema)
  .min(1)
  .max(PRICE_BATCH_MAX)
  .refine((items) => new Set(items.map((item) => item.variantId)).size === items.length);
export const priceBookPageSchema = pageSchema(priceBookSchema);
export const priceBookDetailSchema = fields
  .extend({ id, ...pageSchema(priceBookItemSchema).shape })
  .refine(ordered);
export const pricePageQuerySchema = cursorQuerySchema.extend({ cursor: id.optional() });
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
        book.isActive &&
        (book.branchId === null || book.branchId === branchId) &&
        (!book.validFrom || Date.parse(book.validFrom) <= time) &&
        (!book.validTo || time < Date.parse(book.validTo)),
    )
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        Number(b.branchId !== null) - Number(a.branchId !== null) ||
        a.id.localeCompare(b.id),
    )[0];
  return { price: winner?.price ?? basePrice, priceBookId: winner?.id ?? null };
}
