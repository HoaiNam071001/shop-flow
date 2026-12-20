import {
  createProductSchema,
  ERROR_CODES,
  productSchema,
  updateProductModifierGroupsSchema,
  updateProductSchema,
  type Product,
  type UpdateProduct,
} from '@shopflow/contracts';

import { ApiRequestError, patchJson, postJson, putJson } from '@/lib/api-client';
import { PRODUCTS_PATH, productPath } from '@/lib/catalog-api';

import type { Attributes } from './attribute-fields';
import type { ValidProductFields, ValidVariant } from './product-form';
import { writeOptionGroups, writeVariant, type ProductCheckpoint } from './product-write-variants';

type Submission = { fields: ValidProductFields; attributes: Attributes };
const MODIFIER_GROUPS = 'modifier-groups';

export class VariantWriteError extends Error {
  constructor(
    readonly reason: unknown,
    readonly key: string,
  ) {
    super('Could not save variant', { cause: reason });
    this.name = 'VariantWriteError';
  }
}

function isConflict(error: unknown): boolean {
  return error instanceof ApiRequestError && error.code === ERROR_CODES.CONFLICT;
}

function details({ fields, attributes }: Submission): UpdateProduct {
  const { name, categoryId, taxRateBps, imageUrl, scope } = fields;
  return { name, categoryId, taxRateBps, imageUrl, scope, attributes };
}

function changedDetails(product: Product, input: Submission): UpdateProduct {
  const body = Object.fromEntries(
    Object.entries(details(input)).filter(
      ([key, value]) =>
        JSON.stringify(value) !==
        JSON.stringify(Object.getOwnPropertyDescriptor(product, key)?.value),
    ),
  );
  return updateProductSchema.parse(body);
}

async function create(
  input: Submission,
  progress: ProductCheckpoint,
  token: string,
): Promise<Product> {
  const { productTypeId, optionGroupIds, variants } = input.fields;
  const body = createProductSchema.parse({
    ...details(input),
    productTypeId,
    optionGroupIds,
    variants: variants.map(({ sku, barcode, basePrice, optionValues }) => ({
      sku,
      barcode,
      basePrice,
      optionValues,
    })),
  });
  try {
    const product = progress.remember(
      await postJson(PRODUCTS_PATH, productSchema, { token, body }),
    );
    variants.forEach(({ key }, index) => {
      const saved = product.variants[index];
      if (saved) {
        progress.alias(key, saved.id);
      }
    });
    return product;
  } catch (error) {
    if (isConflict(error)) {
      throw new VariantWriteError(error, variants[0]?.key ?? '');
    }
    throw error;
  }
}

async function patch(
  product: Product,
  body: UpdateProduct,
  progress: ProductCheckpoint,
  token: string,
): Promise<Product> {
  if (!Object.keys(body).length) {
    return product;
  }
  return progress.remember(
    await patchJson(productPath(product.id), productSchema, { token, body }),
  );
}

async function saveRows(
  product: Product,
  variants: ValidVariant[],
  progress: ProductCheckpoint,
  token: string,
): Promise<Product> {
  let current = product;
  for (const row of variants) {
    try {
      current = await writeVariant(progress, current, row, token);
    } catch (error) {
      if (isConflict(error)) {
        throw new VariantWriteError(error, row.key);
      }
      throw error;
    }
  }
  return current;
}

export async function saveProduct(
  input: Submission,
  progress: ProductCheckpoint,
  token: string,
): Promise<Product> {
  const { fields } = input;
  let product = progress.current();
  if (product) {
    const body = changedDetails(product, input);
    if (fields.status === 'discontinued' && fields.status !== product.status) {
      body.status = fields.status;
    }
    product = await patch(product, body, progress, token);
    product = await writeOptionGroups(
      product,
      progress,
      { ids: fields.optionGroupIds, rows: fields.variants },
      token,
    );
  } else {
    product = await create(input, progress, token);
  }
  product = await saveRows(product, fields.variants, progress, token);
  if (JSON.stringify(product.modifierGroupIds) !== JSON.stringify(fields.modifierGroupIds)) {
    const body = updateProductModifierGroupsSchema.parse({
      modifierGroupIds: fields.modifierGroupIds,
    });
    product = progress.remember(
      await putJson(`${productPath(product.id)}/${MODIFIER_GROUPS}`, productSchema, {
        token,
        body,
      }),
    );
  }
  const status = product.status !== fields.status ? fields.status : undefined;
  return patch(product, status ? { status } : {}, progress, token);
}
