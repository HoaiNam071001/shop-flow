import {
  createProductSchema,
  productSchema,
  productScopeSchema,
  updateProductModifierGroupsSchema,
  variantInputSchema,
  VARIANTS_PER_PRODUCT_MAX,
  type Product,
} from '@shopflow/contracts';
import { z } from 'zod';

import { t } from '@/i18n';

import { ALL_SCOPE } from './product-lookups';

const BPS_PER_PERCENT = 100;
const initialRowId = 'initial-variant';

const tax = z
  .string()
  .trim()
  .regex(/^\d+(?:[.,]\d{1,2})?$/)
  .transform((value) => Math.round(Number(value.replace(',', '.')) * BPS_PER_PERCENT))
  .pipe(createProductSchema.shape.taxRateBps.removeDefault());

export const draftVariantSchema = z.object({
  key: z.string().min(1),
  sku: z.string().trim().pipe(variantInputSchema.shape.sku),
  barcode: z
    .string()
    .trim()
    .transform((value) => value || null)
    .pipe(variantInputSchema.shape.barcode.removeDefault()),
  basePrice: z
    .string()
    .trim()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(variantInputSchema.shape.basePrice),
  optionValues: variantInputSchema.shape.optionValues.removeDefault(),
  isActive: z.boolean(),
});

export type DraftVariant = z.input<typeof draftVariantSchema>;
export type ValidVariant = z.output<typeof draftVariantSchema>;

export function emptyVariant(key: string): DraftVariant {
  return { key, sku: '', barcode: '', basePrice: '', optionValues: {}, isActive: true };
}

const base = createProductSchema.omit({ variants: true, attributes: true }).extend({
  taxRateBps: tax,
  imageUrl: z
    .string()
    .trim()
    .transform((value) => value || null)
    .pipe(createProductSchema.shape.imageUrl.removeDefault()),
  scope: productScopeSchema,
  status: productSchema.shape.status,
  modifierGroupIds: updateProductModifierGroupsSchema.shape.modifierGroupIds,
  variants: z.array(draftVariantSchema).min(1).max(VARIANTS_PER_PRODUCT_MAX),
});

export const productFormSchema = base.superRefine((value, context) => {
  if (value.status === 'active' && !value.variants.some(({ isActive }) => isActive)) {
    context.addIssue({
      code: 'custom',
      path: ['status'],
      message: t('products.activeVariantRequired'),
    });
  }
  checkVariants(value, context);
});

type Candidate = z.output<typeof base>;

function checkVariants({ variants, optionGroupIds }: Candidate, context: z.RefinementCtx): void {
  for (const [index, candidate] of variants.entries()) {
    const peers = variants.slice(0, index);
    const issues = variantIssues(candidate, peers, optionGroupIds);
    for (const [field, message] of Object.entries(issues)) {
      context.addIssue({ code: 'custom', path: ['variants', index, field], message });
    }
  }
}

type VariantIssues = Partial<Record<'sku' | 'barcode' | 'optionValues', string>>;

export function variantIssues(
  candidate: Pick<ValidVariant, 'sku' | 'barcode' | 'optionValues'>,
  peers: readonly Pick<ValidVariant, 'sku' | 'barcode' | 'optionValues'>[],
  groupIds: readonly string[],
): VariantIssues {
  const issues: VariantIssues = {};
  if (peers.some(({ sku }) => sku.trim().toLowerCase() === candidate.sku.toLowerCase())) {
    issues.sku = t('products.duplicateSku');
  }
  if (candidate.barcode && peers.some(({ barcode }) => barcode?.trim() === candidate.barcode)) {
    issues.barcode = t('products.duplicateBarcode');
  }
  if (!groupIds.every((id) => Boolean(candidate.optionValues[id]))) {
    issues.optionValues = t('products.variantOptionsRequired');
  } else if (
    peers.some((peer) =>
      groupIds.every((id) => peer.optionValues[id] === candidate.optionValues[id]),
    )
  ) {
    issues.optionValues = t('products.duplicateCombination');
  }
  return issues;
}

export type ProductFields = z.input<typeof productFormSchema>;
export type ValidProductFields = z.output<typeof productFormSchema>;

function defaultVariants(product: Product): DraftVariant[] {
  return product.variants.length
    ? product.variants.map((row) => ({
        key: row.id,
        sku: row.sku,
        barcode: row.barcode ?? '',
        basePrice: String(row.basePrice),
        optionValues: row.optionValues,
        isActive: row.isActive,
      }))
    : [emptyVariant(initialRowId)];
}

export function productDefaults(product?: Product, typeId?: string): ProductFields {
  if (product) {
    return {
      name: product.name,
      productTypeId: product.productTypeId,
      categoryId: product.categoryId,
      taxRateBps: String(product.taxRateBps / BPS_PER_PERCENT),
      imageUrl: product.imageUrl ?? '',
      scope: product.scope,
      status: product.status,
      optionGroupIds: product.optionGroupIds,
      modifierGroupIds: product.modifierGroupIds,
      variants: defaultVariants(product),
    };
  }
  return {
    name: '',
    productTypeId: typeId ?? '',
    categoryId: null,
    taxRateBps: '0',
    imageUrl: '',
    scope: ALL_SCOPE,
    status: 'draft',
    optionGroupIds: [],
    modifierGroupIds: [],
    variants: [emptyVariant(initialRowId)],
  };
}
