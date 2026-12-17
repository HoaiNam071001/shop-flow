import { Injectable } from '@nestjs/common';
import {
  type CreateProduct,
  type Product,
  type UpdateProduct,
  type UpdateVariant,
  type Variant,
  type VariantInput,
} from '@shopflow/contracts';

import { toInputJsonObject } from '@/common/json';
import { PrismaService } from '@/prisma/prisma.service';

import { productInclude, toProduct, toVariant } from './products.mapper';
import { type ProductFilter, type ProductStore } from './products.types';
import { orConflict } from './unique-conflict';

const DUPLICATE_VARIANT = 'This SKU or barcode is already used by another variant';

@Injectable()
export class ProductRepository implements ProductStore {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    organizationId: string,
    page: { after?: string; take: number },
    filter: ProductFilter,
  ): Promise<Product[]> {
    const rows = await this.prisma.product.findMany({
      where: {
        organizationId,
        ...(page.after ? { id: { gt: page.after } } : {}),
        ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
        ...(filter.status ? { status: filter.status } : {}),
      },
      orderBy: { id: 'asc' },
      take: page.take,
      include: productInclude(organizationId),
    });
    return rows.map(toProduct);
  }

  async find(organizationId: string, id: string): Promise<Product | null> {
    const row = await this.prisma.product.findFirst({
      where: { id, organizationId },
      include: productInclude(organizationId),
    });
    return row ? toProduct(row) : null;
  }

  async categoryExists(organizationId: string, categoryId: string): Promise<boolean> {
    const found = await this.prisma.category.findFirst({
      where: { id: categoryId, organizationId },
      select: { id: true },
    });
    return found !== null;
  }

  async create(
    organizationId: string,
    createdById: string,
    input: CreateProduct,
  ): Promise<Product> {
    const row = await orConflict(
      this.prisma.product.create({
        data: {
          organizationId,
          productTypeId: input.productTypeId,
          categoryId: input.categoryId,
          name: input.name,
          taxRateBps: input.taxRateBps,
          attributes: toInputJsonObject(input.attributes),
          createdById,
          optionLinks: {
            create: input.optionGroupIds.map((optionGroupId, sort) => ({ optionGroupId, sort })),
          },
          variants: {
            create: input.variants.map((variant, sort) => ({
              organizationId,
              sku: variant.sku,
              barcode: variant.barcode,
              optionValues: variant.optionValues,
              basePrice: variant.basePrice,
              sort,
            })),
          },
        },
        include: productInclude(organizationId),
      }),
      DUPLICATE_VARIANT,
    );
    return toProduct(row);
  }

  async update(organizationId: string, id: string, input: UpdateProduct): Promise<Product | null> {
    const { attributes, ...rest } = input;
    const changed = await this.prisma.product.updateMany({
      where: { id, organizationId },
      data: {
        ...rest,
        ...(attributes === undefined ? {} : { attributes: toInputJsonObject(attributes) }),
      },
    });
    return changed.count === 0 ? null : this.find(organizationId, id);
  }

  async setModifierGroups(
    organizationId: string,
    id: string,
    ids: string[],
  ): Promise<Product | null> {
    return this.prisma.$transaction(async (tx) => {
      const where = { organizationId, id };
      const changed = await tx.product.updateMany({ where, data: { updatedAt: new Date() } });
      if (!changed.count) {
        return null;
      }
      await tx.productModifierGroup.deleteMany({ where: { organizationId, productId: id } });
      if (ids.length) {
        await tx.productModifierGroup.createMany({
          data: ids.map((modifierGroupId, sort) => ({
            organizationId,
            productId: id,
            modifierGroupId,
            sort,
          })),
        });
      }
      return toProduct(
        await tx.product.findUniqueOrThrow({ where, include: productInclude(organizationId) }),
      );
    });
  }

  async addVariant(
    organizationId: string,
    productId: string,
    input: VariantInput,
  ): Promise<Variant | null> {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, organizationId },
      select: { id: true },
    });
    if (!product) {
      return null;
    }
    const last = await this.prisma.productVariant.aggregate({
      where: { productId },
      _max: { sort: true },
    });
    const row = await orConflict(
      this.prisma.productVariant.create({
        data: { ...input, organizationId, productId, sort: (last._max.sort ?? -1) + 1 },
      }),
      DUPLICATE_VARIANT,
    );
    return toVariant(row);
  }

  async updateVariant(
    organizationId: string,
    productId: string,
    variantId: string,
    input: UpdateVariant,
  ): Promise<Variant | null> {
    const changed = await orConflict(
      this.prisma.productVariant.updateMany({
        where: { id: variantId, productId, organizationId },
        data: input,
      }),
      DUPLICATE_VARIANT,
    );
    if (changed.count === 0) {
      return null;
    }
    return toVariant(
      await this.prisma.productVariant.findUniqueOrThrow({ where: { id: variantId } }),
    );
  }
}
