import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  type CreateProduct,
  type Product,
  type ProductScope,
  type UpdateProduct,
  type UpdateProductOptions,
  type UpdateVariant,
  type Variant,
  type VariantInput,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { toInputJsonObject } from '@/common/json';
import { PrismaService } from '@/prisma/prisma.service';

import { lockProduct, replaceProductOptions } from './product-options.persistence';
import { soldAtBranchSql, soldAtBranchWhere } from './product-scope.filter';
import { checkScopeBranches, replaceScopeLinks } from './product-scope.persistence';
import { productSearchSql } from './product-search';
import { productInclude, toProduct, toVariant } from './products.mapper';
import { type ProductFilter, type ProductStore } from './products.types';

const DUPLICATE_VARIANT = 'This SKU or barcode is already used by another variant';
// Prisma may load the product and branch links in separate queries.
const PRODUCT_READ_SNAPSHOT = { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead };

@Injectable()
export class ProductRepository implements ProductStore {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    organizationId: string,
    page: { after?: string; take: number },
    filter: ProductFilter,
  ): Promise<Product[]> {
    return this.prisma.$transaction(async (tx) => {
      if (filter.attributes || filter.q) {
        return this.listMatching(tx, organizationId, page, filter);
      }
      const rows = await tx.product.findMany({
        where: {
          organizationId,
          id: { gt: page.after },
          categoryId: filter.categoryId,
          status: filter.status,
          productTypeId: filter.productTypeId,
          AND: filter.branchId ? soldAtBranchWhere(organizationId, filter.branchId) : undefined,
        },
        orderBy: { id: 'asc' },
        take: page.take,
        include: productInclude(organizationId),
      });
      return rows.map(toProduct);
    }, PRODUCT_READ_SNAPSHOT);
  }

  /**
   * Prisma has no jsonb containment operator: the page of ids is selected with `@>` (served by
   * `idx_products_attributes_gin`) and every other filter, then loaded with Prisma.
   */
  private async listMatching(
    tx: Prisma.TransactionClient,
    organizationId: string,
    page: { after?: string; take: number },
    filter: ProductFilter,
  ): Promise<Product[]> {
    const optional = (value: string | undefined, column: Prisma.Sql, cast: Prisma.Sql) =>
      value === undefined ? Prisma.empty : Prisma.sql`AND ${column} = ${value}::${cast}`;
    const uuid = Prisma.sql`uuid`;
    const ids = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM products
      WHERE organization_id = ${organizationId}::uuid
        ${filter.attributes ? Prisma.sql`AND attributes @> ${JSON.stringify(filter.attributes)}::jsonb` : Prisma.empty}
        ${productSearchSql(filter.q)}
        ${page.after === undefined ? Prisma.empty : Prisma.sql`AND id > ${page.after}::uuid`}
        ${optional(filter.categoryId, Prisma.sql`category_id`, uuid)}
        ${optional(filter.productTypeId, Prisma.sql`product_type_id`, uuid)}
        ${optional(filter.status, Prisma.sql`status`, Prisma.sql`product_status`)}
        ${soldAtBranchSql(filter.branchId)}
      ORDER BY id
      LIMIT ${page.take}`;
    const rows = await tx.product.findMany({
      where: { organizationId, id: { in: ids.map((row) => row.id) } },
      orderBy: { id: 'asc' },
      include: productInclude(organizationId),
    });
    return rows.map(toProduct);
  }

  async find(organizationId: string, id: string): Promise<Product | null> {
    const [row] = await this.prisma.$transaction(
      [
        this.prisma.product.findFirst({
          where: { id, organizationId },
          include: productInclude(organizationId),
        }),
      ],
      PRODUCT_READ_SNAPSHOT,
    );
    return row ? toProduct(row) : null;
  }

  async categoryExists(organizationId: string, categoryId: string): Promise<boolean> {
    const found = await this.prisma.category.findFirst({
      where: { id: categoryId, organizationId },
      select: { id: true },
    });
    return found !== null;
  }

  async branchExists(organizationId: string, branchId: string): Promise<boolean> {
    return (await this.prisma.branch.count({ where: { organizationId, id: branchId } })) > 0;
  }

  async create(
    organizationId: string,
    createdById: string,
    input: CreateProduct,
  ): Promise<Product> {
    const row = await orConflict(
      this.prisma.$transaction(async (tx) => {
        await checkScopeBranches(tx, organizationId, input.scope);
        return tx.product.create({
          data: {
            organizationId,
            productTypeId: input.productTypeId,
            categoryId: input.categoryId,
            name: input.name,
            taxRateBps: input.taxRateBps,
            imageUrl: input.imageUrl,
            attributes: toInputJsonObject(input.attributes),
            createdById,
            scopeMode: input.scope.mode,
            branchScopes: {
              create: input.scope.branchIds.map((branchId) => ({ organizationId, branchId })),
            },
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
        });
      }),
      DUPLICATE_VARIANT,
    );
    return toProduct(row);
  }

  async update(
    organizationId: string,
    id: string,
    input: UpdateProduct,
    beforeScope: ProductScope,
  ): Promise<Product | null> {
    const { attributes, scope, ...rest } = input;
    const where = { id, organizationId };
    return this.prisma.$transaction(async (tx) => {
      if (scope !== undefined && !(await replaceScopeLinks(tx, where, beforeScope, scope))) {
        return null;
      }
      const changed = await tx.product.updateMany({
        where,
        data: {
          ...rest,
          scopeMode: scope?.mode,
          attributes: attributes === undefined ? undefined : toInputJsonObject(attributes),
        },
      });
      if (changed.count === 0) {
        return null;
      }
      return toProduct(
        await tx.product.findUniqueOrThrow({ where, include: productInclude(organizationId) }),
      );
    });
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

  async setOptions(
    organizationId: string,
    id: string,
    options: UpdateProductOptions,
    validate: (product: Product) => void,
  ): Promise<Product | null> {
    return this.prisma.$transaction(async (tx) => {
      const product = await lockProduct(tx, organizationId, id);
      if (!product) {
        return null;
      }
      validate(product);
      await replaceProductOptions(tx, organizationId, id, options);
      return toProduct(
        await tx.product.findUniqueOrThrow({
          where: { organizationId, id },
          include: productInclude(organizationId),
        }),
      );
    });
  }

  async addVariant(
    organizationId: string,
    productId: string,
    input: VariantInput,
    validate: (product: Product) => void,
  ): Promise<Variant | null> {
    return orConflict(
      this.prisma.$transaction(async (tx) => {
        const product = await lockProduct(tx, organizationId, productId);
        if (!product) {
          return null;
        }
        validate(product);
        const last = product.variants.at(-1);
        const row = await tx.productVariant.create({
          data: { ...input, organizationId, productId, sort: (last?.sort ?? -1) + 1 },
        });
        return toVariant(row);
      }),
      DUPLICATE_VARIANT,
    );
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
