import { z } from 'zod';

import { CATALOG_KEY_PATTERN } from './catalog';
import { ATTRIBUTE_URL_MAX_LENGTH, imageUrlSchema } from './catalog-links';
import { productScopeBranchIdSchema, productScopeSchema } from './catalog-product-scope';
import { nonNegativeMoneySchema } from './money';
import { cursorQuerySchema, pageSchema } from './pagination';

export { IMAGE_URL_MAX_LENGTH, imageUrlSchema } from './catalog-links';

export const PRODUCT_STATUSES = ['draft', 'active', 'discontinued'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/** Moves a product may make. `draft` is never a target: a product that went live is not un-made. */
export const PRODUCT_STATUS_TRANSITIONS: Record<ProductStatus, readonly ProductStatus[]> = {
  draft: ['active'],
  active: ['discontinued'],
  discontinued: ['active'],
};

export const PRODUCT_NAME_MAX_LENGTH = 160;
export const PRODUCT_SEARCH_MAX_LENGTH = PRODUCT_NAME_MAX_LENGTH;
export const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;
export const BARCODE_PATTERN = /^[0-9A-Za-z-]{4,32}$/;
export const VARIANTS_PER_PRODUCT_MAX = 100;
export const OPTION_VALUES_PER_GROUP_MAX = 50;
/** Tax in basis points: 800 = 8%. Integer on purpose, like money. */
export const TAX_RATE_BPS_MAX = 10_000;
export const OPTION_GROUPS_PER_PRODUCT_MAX = 3;

const idSchema = z.string().uuid();
const nameSchema = z.string().trim().min(1).max(PRODUCT_NAME_MAX_LENGTH);
const skuSchema = z.string().regex(SKU_PATTERN);
const barcodeSchema = z.string().regex(BARCODE_PATTERN);
/** Which value of each linked option group a variant stands for: `{ [groupId]: valueId }`. */
const optionSelectionSchema = z.record(idSchema, idSchema);

// ---- option groups (Size, Sugar level, Colour...) shared by many products ----

export const optionValueInputSchema = z
  .object({ key: z.string().regex(CATALOG_KEY_PATTERN), label: nameSchema })
  .strict();

export const createOptionGroupSchema = z
  .object({
    key: z.string().regex(CATALOG_KEY_PATTERN),
    name: nameSchema,
    values: z.array(optionValueInputSchema).min(1).max(OPTION_VALUES_PER_GROUP_MAX),
  })
  .strict()
  .superRefine((group, context) => {
    const keys = group.values.map((value) => value.key);
    if (new Set(keys).size !== keys.length) {
      context.addIssue({ code: 'custom', path: ['values'], message: 'Value keys must be unique' });
    }
  });

export const updateOptionGroupSchema = z
  .object({ name: nameSchema, sort: z.number().int() })
  .partial()
  .strict();

export const updateOptionValueSchema = z
  .object({ label: nameSchema, sort: z.number().int(), deprecated: z.boolean() })
  .partial()
  .strict();

export const optionValueSchema = z.object({
  id: idSchema,
  key: z.string(),
  label: z.string(),
  sort: z.number().int(),
  deprecated: z.boolean(),
});

export const optionGroupSchema = z.object({
  id: idSchema,
  key: z.string(),
  name: z.string(),
  sort: z.number().int(),
  values: z.array(optionValueSchema),
});

// ---- variants ----

export const variantInputSchema = z
  .object({
    sku: skuSchema,
    barcode: barcodeSchema.nullable().default(null),
    optionValues: optionSelectionSchema.default({}),
    basePrice: nonNegativeMoneySchema,
  })
  .strict();

export const updateVariantSchema = z
  .object({
    barcode: barcodeSchema.nullable(),
    basePrice: nonNegativeMoneySchema,
    isActive: z.boolean(),
    sort: z.number().int(),
  })
  .partial()
  .strict();

export const variantSchema = z.object({
  id: idSchema,
  sku: z.string(),
  barcode: z.string().nullable(),
  optionValues: optionSelectionSchema,
  basePrice: nonNegativeMoneySchema,
  isActive: z.boolean(),
  sort: z.number().int(),
});

// ---- products ----

const productScopeWithDefault = productScopeSchema.default({ mode: 'all', branchIds: [] });

export const createProductSchema = z
  .object({
    productTypeId: idSchema,
    categoryId: idSchema.nullable().default(null),
    name: nameSchema,
    taxRateBps: z.number().int().min(0).max(TAX_RATE_BPS_MAX).default(0),
    imageUrl: imageUrlSchema.nullable().default(null),
    scope: productScopeWithDefault,
    /** Checked against the product type's attribute definitions. */
    attributes: z.record(z.string(), z.unknown()).default({}),
    optionGroupIds: z.array(idSchema).max(OPTION_GROUPS_PER_PRODUCT_MAX).default([]),
    variants: z.array(variantInputSchema).min(1).max(VARIANTS_PER_PRODUCT_MAX),
  })
  .strict();

export const updateProductOptionsSchema = z
  .object({
    optionGroupIds: z.array(idSchema).max(OPTION_GROUPS_PER_PRODUCT_MAX),
    variants: z
      .array(z.object({ id: idSchema, optionValues: optionSelectionSchema }).strict())
      .min(1)
      .max(VARIANTS_PER_PRODUCT_MAX),
  })
  .strict();

export type UpdateProductOptions = z.infer<typeof updateProductOptionsSchema>;

export const updateProductSchema = z
  .object({
    name: nameSchema,
    categoryId: idSchema.nullable(),
    taxRateBps: z.number().int().min(0).max(TAX_RATE_BPS_MAX),
    imageUrl: imageUrlSchema.nullable(),
    attributes: z.record(z.string(), z.unknown()),
    status: z.enum(PRODUCT_STATUSES),
    scope: productScopeSchema,
  })
  .partial()
  .strict();

export const productSchema = z.object({
  id: idSchema,
  productTypeId: idSchema,
  categoryId: idSchema.nullable(),
  name: z.string(),
  status: z.enum(PRODUCT_STATUSES),
  scope: productScopeWithDefault,
  taxRateBps: z.number().int(),
  imageUrl: z.string().nullable(),
  attributes: z.record(z.string(), z.unknown()),
  optionGroupIds: z.array(idSchema),
  modifierGroupIds: z.array(idSchema),
  variants: z.array(variantSchema),
});

export const ATTRIBUTE_FILTER_VALUE_MAX = ATTRIBUTE_URL_MAX_LENGTH;

/**
 * `attributeKey` + `attributeValue` filter on one attribute of one product type, so the value can
 * be read with that attribute's data type (`"true"` as a boolean, `"12"` as a number).
 */
export const productListQuerySchema = cursorQuerySchema
  .extend({
    q: z.string().trim().min(1).max(PRODUCT_SEARCH_MAX_LENGTH).optional(),
    categoryId: idSchema.optional(),
    status: z.enum(PRODUCT_STATUSES).optional(),
    productTypeId: idSchema.optional(),
    branchId: productScopeBranchIdSchema.optional(),
    attributeKey: z.string().regex(CATALOG_KEY_PATTERN).optional(),
    attributeValue: z.string().min(1).max(ATTRIBUTE_FILTER_VALUE_MAX).optional(),
  })
  .superRefine((query, ctx) => {
    if ((query.attributeKey === undefined) !== (query.attributeValue === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['attributeValue'],
        message: 'attributeKey and attributeValue go together',
      });
    }
    if (query.attributeKey !== undefined && query.productTypeId === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['productTypeId'],
        message: 'An attribute filter needs productTypeId',
      });
    }
  });

export const productPageSchema = pageSchema(productSchema);
export const optionGroupPageSchema = pageSchema(optionGroupSchema);

export type OptionValue = z.infer<typeof optionValueSchema>;
export type OptionGroup = z.infer<typeof optionGroupSchema>;
export type CreateOptionGroup = z.infer<typeof createOptionGroupSchema>;
export type OptionValueInput = z.infer<typeof optionValueInputSchema>;
export type UpdateOptionGroup = z.infer<typeof updateOptionGroupSchema>;
export type UpdateOptionValue = z.infer<typeof updateOptionValueSchema>;
export type VariantInput = z.infer<typeof variantInputSchema>;
export type UpdateVariant = z.infer<typeof updateVariantSchema>;
export type Variant = z.infer<typeof variantSchema>;
export type CreateProduct = z.infer<typeof createProductSchema>;
export type UpdateProduct = z.infer<typeof updateProductSchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
