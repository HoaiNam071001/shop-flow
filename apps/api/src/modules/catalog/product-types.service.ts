import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ATTRIBUTE_NOT_FILTERABLE,
  ATTRIBUTES_PER_TYPE_MAX,
  ERROR_CODES,
  attributeTypeCanFilter,
  type AttributeDefinition,
  type AttributeDefinitionInput,
  type CreateProductType,
  type CursorQuery,
  type ProductType,
  type UpdateAttributeDefinition,
  type UpdateProductType,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { CATALOG_STORE } from './catalog.constants';
import { type CatalogStore } from './catalog.types';

export type ProductTypeList = { items: ProductType[]; nextCursor: string | null };

const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });

@Injectable()
export class ProductTypesService {
  constructor(@Inject(CATALOG_STORE) private readonly store: CatalogStore) {}

  async list(organizationId: string, query: CursorQuery): Promise<ProductTypeList> {
    const rows = await this.store.listProductTypes(organizationId, {
      after: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  create(organizationId: string, input: CreateProductType): Promise<ProductType> {
    return this.store.createProductType(organizationId, input);
  }

  async update(organizationId: string, id: string, input: UpdateProductType): Promise<ProductType> {
    const updated = await this.store.updateProductType(organizationId, id, input);
    if (!updated) {
      throw notFound('Product type');
    }
    return updated;
  }

  async addAttribute(
    organizationId: string,
    productTypeId: string,
    input: AttributeDefinitionInput,
  ): Promise<AttributeDefinition> {
    const type = await this.store.findProductType(organizationId, productTypeId);
    if (!type) {
      throw notFound('Product type');
    }
    if (type.attributes.length >= ATTRIBUTES_PER_TYPE_MAX) {
      throw new AppError(ERROR_CODES.CONFLICT, 'Too many attributes on this product type', {
        status: HttpStatus.CONFLICT,
      });
    }
    const created = await this.store.createAttribute(organizationId, productTypeId, input);
    if (!created) {
      throw notFound('Product type');
    }
    return created;
  }

  async updateAttribute(
    organizationId: string,
    productTypeId: string,
    attributeId: string,
    input: UpdateAttributeDefinition,
  ): Promise<AttributeDefinition> {
    if (input.filterable === true) {
      const type = await this.store.findProductType(organizationId, productTypeId);
      const definition = type?.attributes.find(({ id }) => id === attributeId);
      if (!definition) {
        throw notFound('Attribute');
      }
      if (!attributeTypeCanFilter(definition.dataType)) {
        throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Request validation failed', {
          status: HttpStatus.BAD_REQUEST,
          details: [{ path: 'filterable', message: ATTRIBUTE_NOT_FILTERABLE }],
        });
      }
    }
    const updated = await this.store.updateAttribute(
      organizationId,
      productTypeId,
      attributeId,
      input,
    );
    if (!updated) {
      throw notFound('Attribute');
    }
    return updated;
  }
}
