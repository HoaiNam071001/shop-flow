import {
  type CreateProduct,
  type Product,
  type ProductListQuery,
  type ProductScope,
  type UpdateProduct,
  type UpdateVariant,
  type Variant,
  type VariantInput,
} from '@shopflow/contracts';

import { type AttributeMatch } from './attribute-filter';

export type ProductFilter = Pick<
  ProductListQuery,
  'branchId' | 'categoryId' | 'status' | 'productTypeId'
> & {
  /** Products whose `attributes` contain these pairs (jsonb `@>`, served by the GIN index). */
  attributes?: AttributeMatch;
};

/**
 * Products and variants of one organization. A row of another organization is simply not found.
 * A duplicate sku or barcode throws `AppError(CONFLICT)`.
 */
export type ProductStore = {
  list(
    organizationId: string,
    page: { after?: string; take: number },
    filter: ProductFilter,
  ): Promise<Product[]>;
  find(organizationId: string, id: string): Promise<Product | null>;
  categoryExists(organizationId: string, categoryId: string): Promise<boolean>;
  branchExists(organizationId: string, branchId: string): Promise<boolean>;
  /** Creates the product, its variants and its option links together or not at all. */
  create(organizationId: string, createdById: string, input: CreateProduct): Promise<Product>;
  update(
    organizationId: string,
    id: string,
    input: UpdateProduct,
    beforeScope: ProductScope,
  ): Promise<Product | null>;
  setModifierGroups(organizationId: string, id: string, ids: string[]): Promise<Product | null>;
  addVariant(
    organizationId: string,
    productId: string,
    input: VariantInput,
  ): Promise<Variant | null>;
  updateVariant(
    organizationId: string,
    productId: string,
    variantId: string,
    input: UpdateVariant,
  ): Promise<Variant | null>;
};
