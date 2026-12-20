import {
  updateProductOptionsSchema,
  updateVariantSchema,
  variantInputSchema,
  productSchema,
  variantSchema,
  type Product,
  type Variant,
} from '@shopflow/contracts';

import { patchJson, postJson, putJson } from '@/lib/api-client';
import { productPath } from '@/lib/catalog-api';

import type { ValidVariant } from './product-form';

const VARIANTS = 'variants';
const OPTIONS = 'options';

export class ProductCheckpoint {
  private product?: Product;
  private wrote = false;
  private readonly aliases = new Map<string, string>();

  constructor(product?: Product) {
    this.product = product;
  }

  current(): Product | undefined {
    return this.product;
  }

  remember(product: Product): Product {
    this.product = product;
    this.wrote = true;
    return product;
  }

  snapshot(): { product?: Product; wrote: boolean; aliases: ReadonlyMap<string, string> } {
    return { product: this.product, wrote: this.wrote, aliases: new Map(this.aliases) };
  }

  clear(): void {
    this.wrote = false;
    this.aliases.clear();
  }

  alias(key: string, id: string): void {
    this.aliases.set(key, id);
  }

  storedId(key: string): string {
    return this.aliases.get(key) ?? key;
  }
}

function same(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export async function writeOptionGroups(
  product: Product,
  progress: ProductCheckpoint,
  selection: { ids: string[]; rows: ValidVariant[] },
  token: string,
): Promise<Product> {
  const byId = new Map(selection.rows.map((row) => [progress.storedId(row.key), row.optionValues]));
  const variants = product.variants.map((row) => ({
    id: row.id,
    optionValues: byId.get(row.id) ?? row.optionValues,
  }));
  const changed =
    !same(selection.ids, product.optionGroupIds) ||
    !same(
      variants.map(({ optionValues }) => optionValues),
      product.variants.map(({ optionValues }) => optionValues),
    );
  if (!changed) {
    return product;
  }
  return progress.remember(
    await putJson(`${productPath(product.id)}/${OPTIONS}`, productSchema, {
      token,
      body: updateProductOptionsSchema.parse({ optionGroupIds: selection.ids, variants }),
    }),
  );
}

function replaceVariant(product: Product, variant: Variant): Product {
  const found = product.variants.some(({ id }) => id === variant.id);
  const variants = found
    ? product.variants.map((row) => (row.id === variant.id ? variant : row))
    : [...product.variants, variant];
  return { ...product, variants };
}

export async function writeVariant(
  progress: ProductCheckpoint,
  product: Product,
  row: ValidVariant,
  token: string,
): Promise<Product> {
  const { key, sku, barcode, basePrice, optionValues, isActive } = row;
  const path = `${productPath(product.id)}/${VARIANTS}`;
  const before = product.variants.find(({ id }) => id === progress.storedId(key));
  const loaded =
    before ??
    (await postJson(path, variantSchema, {
      token,
      body: variantInputSchema.parse({ sku, barcode, basePrice, optionValues }),
    }));
  if (!before) {
    progress.alias(key, loaded.id);
    progress.remember(replaceVariant(product, loaded));
  }
  if (
    loaded.basePrice === basePrice &&
    loaded.barcode === barcode &&
    loaded.isActive === isActive
  ) {
    return progress.current() ?? product;
  }
  const body = updateVariantSchema.parse({ basePrice, barcode, isActive });
  const saved = await patchJson(`${path}/${loaded.id}`, variantSchema, { token, body });
  return progress.remember(replaceVariant(progress.current() ?? product, saved));
}
