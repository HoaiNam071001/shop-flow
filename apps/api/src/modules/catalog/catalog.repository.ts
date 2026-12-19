import { Injectable } from '@nestjs/common';
import {
  CATEGORY_MAX_COUNT,
  type AttributeDefinition,
  type AttributeDefinitionInput,
  type Category,
  type CreateProductType,
  type ProductType,
  type UpdateAttributeDefinition,
  type UpdateCategory,
  type UpdateProductType,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { PRODUCT_TYPE_INCLUDE, toAttribute, toCategory, toProductType } from './catalog.mapper';
import { type CatalogStore } from './catalog.types';

function categoryProductCount(organizationId: string) {
  return { _count: { select: { products: { where: { organizationId } } } } };
}

@Injectable()
export class CatalogRepository implements CatalogStore {
  constructor(private readonly prisma: PrismaService) {}

  async listProductTypes(
    organizationId: string,
    page: { after?: string; take: number },
  ): Promise<ProductType[]> {
    const rows = await this.prisma.productType.findMany({
      where: { organizationId, ...(page.after ? { id: { gt: page.after } } : {}) },
      orderBy: { id: 'asc' },
      take: page.take,
      include: PRODUCT_TYPE_INCLUDE,
    });
    return rows.map(toProductType);
  }

  async findProductType(organizationId: string, id: string): Promise<ProductType | null> {
    const row = await this.prisma.productType.findFirst({
      where: { id, organizationId },
      include: PRODUCT_TYPE_INCLUDE,
    });
    return row ? toProductType(row) : null;
  }

  async createProductType(organizationId: string, input: CreateProductType): Promise<ProductType> {
    const row = await orConflict(
      this.prisma.productType.create({
        data: {
          organizationId,
          key: input.key,
          name: input.name,
          behaviors: input.behaviors,
          attributes: {
            create: input.attributes.map((attribute, sort) => ({
              key: attribute.key,
              label: attribute.label,
              dataType: attribute.dataType,
              options: attribute.options,
              required: attribute.required,
              filterable: attribute.filterable,
              sort,
            })),
          },
        },
        include: PRODUCT_TYPE_INCLUDE,
      }),
      'A product type with this key already exists',
    );
    return toProductType(row);
  }

  async updateProductType(
    organizationId: string,
    id: string,
    input: UpdateProductType,
  ): Promise<ProductType | null> {
    const changed = await this.prisma.productType.updateMany({
      where: { id, organizationId },
      data: input,
    });
    return changed.count === 0 ? null : this.findProductType(organizationId, id);
  }

  async createAttribute(
    organizationId: string,
    productTypeId: string,
    input: AttributeDefinitionInput,
  ): Promise<AttributeDefinition | null> {
    const owner = await this.prisma.productType.findFirst({
      where: { id: productTypeId, organizationId },
      select: { id: true },
    });
    if (!owner) {
      return null;
    }
    const last = await this.prisma.attributeDefinition.aggregate({
      where: { productTypeId },
      _max: { sort: true },
    });
    const row = await orConflict(
      this.prisma.attributeDefinition.create({
        data: { ...input, productTypeId, sort: (last._max.sort ?? -1) + 1 },
      }),
      'This product type already has an attribute with this key',
    );
    return toAttribute(row);
  }

  async updateAttribute(
    organizationId: string,
    productTypeId: string,
    attributeId: string,
    input: UpdateAttributeDefinition,
  ): Promise<AttributeDefinition | null> {
    const changed = await this.prisma.attributeDefinition.updateMany({
      where: { id: attributeId, productTypeId, productType: { organizationId } },
      data: input,
    });
    if (changed.count === 0) {
      return null;
    }
    const row = await this.prisma.attributeDefinition.findUniqueOrThrow({
      where: { id: attributeId },
    });
    return toAttribute(row);
  }

  async listCategories(organizationId: string): Promise<Category[]> {
    const rows = await this.prisma.category.findMany({
      where: { organizationId },
      orderBy: [{ sort: 'asc' }, { name: 'asc' }, { id: 'asc' }],
      take: CATEGORY_MAX_COUNT,
    });
    if (rows.length === 0) {
      return [];
    }
    const grouped = await this.prisma.product.groupBy({
      by: ['categoryId'],
      where: { organizationId, categoryId: { in: rows.map(({ id }) => id) } },
      _count: { _all: true },
    });
    const counts = new Map(grouped.map(({ categoryId, _count }) => [categoryId, _count._all]));
    return rows.map((row) => toCategory(row, counts.get(row.id) ?? 0));
  }

  async createCategory(
    organizationId: string,
    input: { name: string; parentId: string | null; sort: number },
  ): Promise<Category> {
    const row = await this.prisma.category.create({
      data: { organizationId, ...input },
      include: categoryProductCount(organizationId),
    });
    return toCategory(row, row._count.products);
  }

  async updateCategory(
    organizationId: string,
    id: string,
    input: UpdateCategory,
  ): Promise<Category | null> {
    const changed = await this.prisma.category.updateMany({
      where: { id, organizationId },
      data: input,
    });
    if (changed.count === 0) {
      return null;
    }
    const row = await this.prisma.category.findUniqueOrThrow({
      where: { id, organizationId },
      include: categoryProductCount(organizationId),
    });
    return toCategory(row, row._count.products);
  }
}
