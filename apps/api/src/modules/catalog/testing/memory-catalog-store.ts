import { HttpStatus } from '@nestjs/common';
import {
  ERROR_CODES,
  type AttributeDefinition,
  type AttributeDefinitionInput,
  type Category,
  type CreateProductType,
  type ProductType,
  type UpdateAttributeDefinition,
  type UpdateCategory,
  type UpdateProductType,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { type CatalogStore } from '@/modules/catalog/catalog.types';

import { nextTestId } from './test-ids';

type Owned<T> = T & { organizationId: string };

type CountProducts = (organizationId: string, categoryId: string) => number;

const conflict = (message: string): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT });

/** In-memory stand-in for the database, with the same org scoping and unique keys. */
export class MemoryCatalogStore implements CatalogStore {
  private readonly types: Owned<ProductType>[] = [];
  private readonly categories: Owned<Category>[] = [];
  private countProducts: CountProducts = () => 0;

  setProductCounter(countProducts: CountProducts): void {
    this.countProducts = countProducts;
  }

  private nextId(): string {
    return nextTestId();
  }

  private attributeOf(input: AttributeDefinitionInput, sort: number): AttributeDefinition {
    return { id: this.nextId(), ...input, sort, deprecated: false };
  }

  listProductTypes(
    organizationId: string,
    page: { after?: string; take: number },
  ): Promise<ProductType[]> {
    const rows = this.types
      .filter((type) => type.organizationId === organizationId)
      .filter((type) => page.after === undefined || type.id > page.after)
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, page.take);
    return Promise.resolve(rows.map(({ organizationId: _org, ...type }) => type));
  }

  findProductType(organizationId: string, id: string): Promise<ProductType | null> {
    const found = this.types.find(
      (type) => type.id === id && type.organizationId === organizationId,
    );
    if (!found) {
      return Promise.resolve(null);
    }
    const { organizationId: _org, ...type } = found;
    return Promise.resolve(type);
  }

  createProductType(organizationId: string, input: CreateProductType): Promise<ProductType> {
    if (
      this.types.some((type) => type.organizationId === organizationId && type.key === input.key)
    ) {
      return Promise.reject(conflict('A product type with this key already exists'));
    }
    const type: ProductType = {
      id: this.nextId(),
      key: input.key,
      name: input.name,
      behaviors: input.behaviors,
      isActive: true,
      attributes: input.attributes.map((attribute, sort) => this.attributeOf(attribute, sort)),
    };
    this.types.push({ ...type, organizationId });
    return Promise.resolve(type);
  }

  async updateProductType(
    organizationId: string,
    id: string,
    input: UpdateProductType,
  ): Promise<ProductType | null> {
    const found = this.types.find(
      (type) => type.id === id && type.organizationId === organizationId,
    );
    if (!found) {
      return null;
    }
    Object.assign(found, input);
    return this.findProductType(organizationId, id);
  }

  createAttribute(
    organizationId: string,
    productTypeId: string,
    input: AttributeDefinitionInput,
  ): Promise<AttributeDefinition | null> {
    const found = this.types.find(
      (type) => type.id === productTypeId && type.organizationId === organizationId,
    );
    if (!found) {
      return Promise.resolve(null);
    }
    if (found.attributes.some((attribute) => attribute.key === input.key)) {
      return Promise.reject(conflict('This product type already has an attribute with this key'));
    }
    const attribute = this.attributeOf(input, found.attributes.length);
    found.attributes.push(attribute);
    return Promise.resolve(attribute);
  }

  updateAttribute(
    organizationId: string,
    productTypeId: string,
    attributeId: string,
    input: UpdateAttributeDefinition,
  ): Promise<AttributeDefinition | null> {
    const type = this.types.find(
      (candidate) => candidate.id === productTypeId && candidate.organizationId === organizationId,
    );
    const attribute = type?.attributes.find((candidate) => candidate.id === attributeId);
    if (!attribute) {
      return Promise.resolve(null);
    }
    Object.assign(attribute, input);
    return Promise.resolve(attribute);
  }

  private categoryOf({ organizationId, ...category }: Owned<Category>): Category {
    return { ...category, productCount: this.countProducts(organizationId, category.id) };
  }

  listCategories(organizationId: string): Promise<Category[]> {
    const rows = this.categories
      .filter((category) => category.organizationId === organizationId)
      .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
    return Promise.resolve(rows.map((row) => this.categoryOf(row)));
  }

  createCategory(
    organizationId: string,
    input: { name: string; parentId: string | null; sort: number },
  ): Promise<Category> {
    const category = { id: this.nextId(), isActive: true, productCount: 0, ...input };
    this.categories.push({ ...category, organizationId });
    return Promise.resolve(category);
  }

  updateCategory(
    organizationId: string,
    id: string,
    input: UpdateCategory,
  ): Promise<Category | null> {
    const found = this.categories.find(
      (category) => category.id === id && category.organizationId === organizationId,
    );
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input);
    return Promise.resolve(this.categoryOf(found));
  }
}
