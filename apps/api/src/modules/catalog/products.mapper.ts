import { type Prisma } from '@prisma/client';
import {
  optionGroupSchema,
  optionValueSchema,
  productSchema,
  variantSchema,
  type OptionGroup,
  type OptionValue,
  type Product,
  type Variant,
} from '@shopflow/contracts';

const PRODUCT_INCLUDE = {
  variants: { orderBy: [{ sort: 'asc' }, { sku: 'asc' }] },
  optionLinks: { orderBy: { sort: 'asc' } },
  modifierLinks: { orderBy: { sort: 'asc' } },
  branchScopes: { select: { branchId: true }, orderBy: { branchId: 'asc' } },
} satisfies Prisma.ProductInclude;

export function productInclude(organizationId: string): typeof PRODUCT_INCLUDE & {
  branchScopes: { where: Prisma.ProductBranchScopeWhereInput };
  modifierLinks: { where: Prisma.ProductModifierGroupWhereInput };
} {
  return {
    ...PRODUCT_INCLUDE,
    branchScopes: { ...PRODUCT_INCLUDE.branchScopes, where: { organizationId } },
    modifierLinks: {
      ...PRODUCT_INCLUDE.modifierLinks,
      where: { organizationId, modifierGroup: { organizationId } },
    },
  };
}

export const OPTION_GROUP_INCLUDE = {
  values: { orderBy: [{ sort: 'asc' }, { key: 'asc' }] },
} satisfies Prisma.OptionGroupInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof PRODUCT_INCLUDE }>;
type OptionGroupRow = Prisma.OptionGroupGetPayload<{ include: typeof OPTION_GROUP_INCLUDE }>;

/** Rows pass through the contract schemas, so a bad JSON column fails here and not in a client. */
export function toVariant(row: Prisma.ProductVariantGetPayload<object>): Variant {
  return variantSchema.parse({
    id: row.id,
    sku: row.sku,
    barcode: row.barcode,
    optionValues: row.optionValues,
    basePrice: row.basePrice,
    isActive: row.isActive,
    sort: row.sort,
  });
}

export function toProduct(row: ProductRow): Product {
  return productSchema.parse({
    id: row.id,
    productTypeId: row.productTypeId,
    categoryId: row.categoryId,
    name: row.name,
    status: row.status,
    scope: { mode: row.scopeMode, branchIds: row.branchScopes.map((link) => link.branchId) },
    taxRateBps: row.taxRateBps,
    imageUrl: row.imageUrl,
    attributes: row.attributes,
    optionGroupIds: row.optionLinks.map((link) => link.optionGroupId),
    modifierGroupIds: row.modifierLinks.map((link) => link.modifierGroupId),
    variants: row.variants.map(toVariant),
  });
}

export function toOptionValue(row: Prisma.OptionValueGetPayload<object>): OptionValue {
  return optionValueSchema.parse({
    id: row.id,
    key: row.key,
    label: row.label,
    sort: row.sort,
    deprecated: row.deprecated,
  });
}

export function toOptionGroup(row: OptionGroupRow): OptionGroup {
  return optionGroupSchema.parse({
    id: row.id,
    key: row.key,
    name: row.name,
    sort: row.sort,
    values: row.values.map(toOptionValue),
  });
}
