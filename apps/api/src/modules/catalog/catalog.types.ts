import {
  type AttributeDefinition,
  type AttributeDefinitionInput,
  type Category,
  type CreateProductType,
  type ProductType,
  type UpdateAttributeDefinition,
  type UpdateCategory,
  type UpdateProductType,
} from '@shopflow/contracts';

/**
 * Data access for the catalog. Every method takes the organization first: a row of another
 * organization is simply not found, which is how ownership is enforced.
 * Writes that hit a unique key throw `AppError(CONFLICT)`.
 */
export type CatalogStore = {
  listProductTypes(
    organizationId: string,
    page: { after?: string; take: number },
  ): Promise<ProductType[]>;
  findProductType(organizationId: string, id: string): Promise<ProductType | null>;
  createProductType(organizationId: string, input: CreateProductType): Promise<ProductType>;
  updateProductType(
    organizationId: string,
    id: string,
    input: UpdateProductType,
  ): Promise<ProductType | null>;
  createAttribute(
    organizationId: string,
    productTypeId: string,
    input: AttributeDefinitionInput,
  ): Promise<AttributeDefinition | null>;
  updateAttribute(
    organizationId: string,
    productTypeId: string,
    attributeId: string,
    input: UpdateAttributeDefinition,
  ): Promise<AttributeDefinition | null>;

  listCategories(organizationId: string): Promise<Category[]>;
  createCategory(
    organizationId: string,
    input: { name: string; parentId: string | null; sort: number },
  ): Promise<Category>;
  updateCategory(
    organizationId: string,
    id: string,
    input: UpdateCategory,
  ): Promise<Category | null>;
};
