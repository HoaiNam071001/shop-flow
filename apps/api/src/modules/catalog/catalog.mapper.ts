import { type Prisma } from '@prisma/client';
import {
  attributeDefinitionSchema,
  categorySchema,
  productTypeSchema,
  type AttributeDefinition,
  type Category,
  type ProductType,
} from '@shopflow/contracts';

export const PRODUCT_TYPE_INCLUDE = {
  attributes: { orderBy: [{ sort: 'asc' }, { key: 'asc' }] },
} satisfies Prisma.ProductTypeInclude;

type AttributeRow = Prisma.AttributeDefinitionGetPayload<object>;
type ProductTypeRow = Prisma.ProductTypeGetPayload<{ include: typeof PRODUCT_TYPE_INCLUDE }>;

/** Rows are parsed through the contract schemas so a bad JSON column fails loudly here. */
export function toAttribute(row: AttributeRow): AttributeDefinition {
  return attributeDefinitionSchema.parse({
    id: row.id,
    key: row.key,
    label: row.label,
    dataType: row.dataType,
    options: row.options ?? undefined,
    required: row.required,
    filterable: row.filterable,
    sort: row.sort,
    deprecated: row.deprecated,
  });
}

export function toProductType(row: ProductTypeRow): ProductType {
  return productTypeSchema.parse({
    id: row.id,
    key: row.key,
    name: row.name,
    behaviors: row.behaviors,
    isActive: row.isActive,
    attributes: row.attributes.map(toAttribute),
  });
}

export function toCategory(row: Prisma.CategoryGetPayload<object>, productCount: number): Category {
  return categorySchema.parse({
    id: row.id,
    parentId: row.parentId,
    productCount,
    isActive: row.isActive,
    name: row.name,
    sort: row.sort,
  });
}
