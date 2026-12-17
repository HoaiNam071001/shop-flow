import { type Prisma, type PrismaClient } from '@prisma/client';
import {
  buildAttributesSchema,
  type CreateProductType,
  type ProductType,
} from '@shopflow/contracts';

import { PRODUCT_TYPE_INCLUDE, toProductType } from '@/modules/catalog';

import {
  DEMO_CATEGORIES,
  DEMO_PRODUCT_TYPES,
  DEMO_PRODUCTS,
  DEMO_SIZE_GROUP,
  type DemoProduct,
} from './demo-catalog';

type Tx = Prisma.TransactionClient;

export type DemoSeedResult = { productsCreated: number; productsSkipped: number };

type Lookups = {
  organizationId: string;
  types: Map<string, ProductType>;
  categoryIds: Map<string, string>;
  size: { groupId: string; valueIds: Map<string, string> };
};

/**
 * Finds or creates the type, then adds the demo attributes it lacks (a type made by hand keeps its
 * own). Returns the type as stored, so products are checked against the real definitions.
 */
async function ensureType(tx: Tx, organizationId: string, type: CreateProductType) {
  const { id } =
    (await tx.productType.findFirst({
      where: { organizationId, key: type.key },
      select: { id: true },
    })) ??
    (await tx.productType.create({
      data: { organizationId, key: type.key, name: type.name, behaviors: type.behaviors },
      select: { id: true },
    }));
  await tx.attributeDefinition.createMany({
    data: type.attributes.map((attribute, sort) => ({
      productTypeId: id,
      key: attribute.key,
      label: attribute.label,
      dataType: attribute.dataType,
      ...(attribute.options ? { options: attribute.options } : {}),
      required: attribute.required,
      filterable: attribute.filterable,
      sort,
    })),
    skipDuplicates: true,
  });
  const stored = await tx.productType.findUniqueOrThrow({
    where: { id },
    include: PRODUCT_TYPE_INCLUDE,
  });
  return toProductType(stored);
}

async function ensureCategory(tx: Tx, organizationId: string, name: string, sort: number) {
  const existing = await tx.category.findFirst({
    where: { organizationId, name, parentId: null },
    select: { id: true },
  });
  return (
    existing ??
    (await tx.category.create({ data: { organizationId, name, sort }, select: { id: true } }))
  ).id;
}

async function ensureSizeGroup(tx: Tx, organizationId: string): Promise<Lookups['size']> {
  const group =
    (await tx.optionGroup.findFirst({
      where: { organizationId, key: DEMO_SIZE_GROUP.key },
      select: { id: true },
    })) ??
    (await tx.optionGroup.create({
      data: { organizationId, key: DEMO_SIZE_GROUP.key, name: DEMO_SIZE_GROUP.name },
      select: { id: true },
    }));
  // A group made by hand may lack some sizes: add the missing ones, keep the rest untouched.
  await tx.optionValue.createMany({
    data: DEMO_SIZE_GROUP.values.map((value, sort) => ({
      ...value,
      sort,
      optionGroupId: group.id,
    })),
    skipDuplicates: true,
  });
  const values = await tx.optionValue.findMany({
    where: { optionGroupId: group.id },
    select: { id: true, key: true },
  });
  return { groupId: group.id, valueIds: new Map(values.map((value) => [value.key, value.id])) };
}

function lookup(map: Map<string, string>, key: string): string {
  const id = map.get(key);
  if (!id) {
    throw new Error(`Demo data refers to "${key}", which the demo seed did not create`);
  }
  return id;
}

async function createProduct(tx: Tx, data: Lookups, product: DemoProduct): Promise<boolean> {
  const skus = product.variants.map((variant) => variant.sku);
  const taken = await tx.productVariant.count({
    where: { organizationId: data.organizationId, sku: { in: skus } },
  });
  if (taken > 0) {
    return false;
  }
  const type = data.types.get(product.typeKey);
  if (!type) {
    throw new Error(`Demo product "${product.name}" has an unknown type "${product.typeKey}"`);
  }
  // Same check as the API: an existing type may define attributes the demo data does not fit.
  if (!buildAttributesSchema(type.attributes).safeParse(product.attributes).success) {
    throw new Error(`Demo product "${product.name}" does not fit the stored "${type.key}" type`);
  }
  const sized = product.variants.some((variant) => variant.size !== undefined);
  await tx.product.create({
    data: {
      organizationId: data.organizationId,
      productTypeId: type.id,
      categoryId: lookup(data.categoryIds, product.category),
      name: product.name,
      status: 'active',
      imageUrl: product.image,
      attributes: product.attributes,
      variants: {
        create: product.variants.map((variant, sort) => ({
          organizationId: data.organizationId,
          sku: variant.sku,
          basePrice: variant.basePrice,
          sort,
          optionValues: variant.size
            ? { [data.size.groupId]: lookup(data.size.valueIds, variant.size) }
            : {},
        })),
      },
      ...(sized ? { optionLinks: { create: [{ optionGroupId: data.size.groupId }] } } : {}),
    },
  });
  return true;
}

async function prepare(tx: Tx): Promise<Lookups> {
  const organization = await tx.organization.findFirst({ select: { id: true } });
  if (!organization) {
    throw new Error('No organization yet: run `pnpm db:seed` before the demo seed');
  }
  const organizationId = organization.id;
  const types = new Map<string, ProductType>();
  for (const type of DEMO_PRODUCT_TYPES) {
    types.set(type.key, await ensureType(tx, organizationId, type));
  }
  const categoryIds = new Map<string, string>();
  for (const [sort, name] of DEMO_CATEGORIES.entries()) {
    categoryIds.set(name, await ensureCategory(tx, organizationId, name, sort));
  }
  return { organizationId, types, categoryIds, size: await ensureSizeGroup(tx, organizationId) };
}

/** Idempotent: a product whose SKUs already exist is left as it is (and maybe edited by hand). */
export function seedDemoCatalog(db: PrismaClient): Promise<DemoSeedResult> {
  return db.$transaction(async (tx) => {
    const data = await prepare(tx);
    let productsCreated = 0;
    for (const product of DEMO_PRODUCTS) {
      if (await createProduct(tx, data, product)) {
        productsCreated += 1;
      }
    }
    return { productsCreated, productsSkipped: DEMO_PRODUCTS.length - productsCreated };
  });
}
