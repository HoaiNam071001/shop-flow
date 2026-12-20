import { HttpStatus } from '@nestjs/common';
import {
  ERROR_CODES,
  isSoldAtBranch,
  type CreateProduct,
  type Product,
  type ProductScope,
  type UpdateProduct,
  type UpdateProductOptions,
  type UpdateVariant,
  type Variant,
  type VariantInput,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { type CatalogStore } from '@/modules/catalog/catalog.types';
import { assertScopeUnchanged, invalidScopeBranch } from '@/modules/catalog/product-scope.rules';
import { normalizeProductSearch } from '@/modules/catalog/product-search';
import { type ProductFilter, type ProductStore } from '@/modules/catalog/products.types';

import { nextTestId } from './test-ids';

type Owned = Product & { organizationId: string };
export type TestBranch = { id: string; organizationId: string; isActive: boolean };

const withoutOwner = ({ organizationId: _owner, ...product }: Owned): Product => product;

function containsValue(stored: unknown, filter: unknown): boolean {
  if (Array.isArray(filter)) {
    return Array.isArray(stored) && filter.every((value: unknown) => stored.includes(value));
  }
  return stored === filter;
}

/** In-memory stand-in for the database, with the same org scoping and unique sku / barcode. */
export class MemoryProductStore implements ProductStore {
  private readonly products: Owned[] = [];

  constructor(
    private readonly catalog: CatalogStore,
    private readonly branches: TestBranch[],
  ) {}

  private checkBranches(
    organizationId: string,
    scope: ProductScope,
    retained: string[] = [],
  ): void {
    const valid = scope.branchIds.every((id) =>
      this.branches.some(
        (branch) =>
          branch.id === id &&
          branch.organizationId === organizationId &&
          (branch.isActive || retained.includes(id)),
      ),
    );
    if (!valid) {
      throw invalidScopeBranch();
    }
  }

  private assertUnique(organizationId: string, incoming: readonly VariantInput[]): void {
    const used = this.products
      .filter((product) => product.organizationId === organizationId)
      .flatMap((product) => product.variants);
    const clash = incoming.some((variant) =>
      used.some(
        (other) =>
          other.sku === variant.sku ||
          (variant.barcode !== null && other.barcode === variant.barcode),
      ),
    );
    if (clash) {
      throw new AppError(ERROR_CODES.CONFLICT, 'This SKU or barcode is already used', {
        status: HttpStatus.CONFLICT,
      });
    }
  }

  list(
    organizationId: string,
    page: { after?: string; take: number },
    filter: ProductFilter,
  ): Promise<Product[]> {
    const { branchId, q } = filter;
    const needle = q === undefined ? undefined : normalizeProductSearch(q);
    return Promise.resolve(
      this.products
        .filter((product) => product.organizationId === organizationId)
        .filter(
          (product) =>
            needle === undefined ||
            normalizeProductSearch(product.name).includes(needle) ||
            product.variants.some(({ sku }) => sku.toLowerCase().includes(needle)),
        )
        .filter((product) => page.after === undefined || product.id > page.after)
        .filter((product) => !filter.categoryId || product.categoryId === filter.categoryId)
        .filter((product) => !filter.status || product.status === filter.status)
        .filter(
          (product) =>
            branchId === undefined ||
            (product.status === 'active' && isSoldAtBranch(product.scope, branchId)),
        )
        .filter(
          (product) => !filter.productTypeId || product.productTypeId === filter.productTypeId,
        )
        .filter((product) =>
          Object.entries(filter.attributes ?? {}).every(([key, value]) =>
            containsValue(product.attributes[key], value),
          ),
        )
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, page.take)
        .map(withoutOwner),
    );
  }

  countInCategory(organizationId: string, categoryId: string): number {
    return this.products.filter(
      (product) => product.organizationId === organizationId && product.categoryId === categoryId,
    ).length;
  }

  priceProducts(org: string, categoryId?: string): Product[] {
    return this.products
      .filter(
        (product) =>
          product.organizationId === org &&
          (categoryId === undefined || product.categoryId === categoryId),
      )
      .map(withoutOwner);
  }

  variants(org: string): Variant[] {
    return this.products.filter((p) => p.organizationId === org).flatMap((p) => p.variants);
  }
  find(organizationId: string, id: string): Promise<Product | null> {
    const found = this.products.find((p) => p.id === id && p.organizationId === organizationId);
    return Promise.resolve(found ? withoutOwner(found) : null);
  }

  async categoryExists(organizationId: string, categoryId: string): Promise<boolean> {
    const all = await this.catalog.listCategories(organizationId);
    return all.some((category) => category.id === categoryId);
  }

  branchExists(organizationId: string, branchId: string): Promise<boolean> {
    return Promise.resolve(
      this.branches.some(
        (branch) => branch.id === branchId && branch.organizationId === organizationId,
      ),
    );
  }

  create(organizationId: string, _createdById: string, input: CreateProduct): Promise<Product> {
    try {
      this.checkBranches(organizationId, input.scope);
      this.assertUnique(organizationId, input.variants);
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error('unknown'));
    }
    const product: Owned = {
      id: nextTestId(),
      organizationId,
      productTypeId: input.productTypeId,
      categoryId: input.categoryId,
      name: input.name,
      status: 'draft',
      scope: input.scope,
      taxRateBps: input.taxRateBps,
      imageUrl: input.imageUrl,
      attributes: input.attributes,
      optionGroupIds: input.optionGroupIds,
      modifierGroupIds: [],
      variants: input.variants.map((variant, sort) => ({
        id: nextTestId(),
        sku: variant.sku,
        barcode: variant.barcode,
        optionValues: variant.optionValues,
        basePrice: variant.basePrice,
        isActive: true,
        sort,
      })),
    };
    this.products.push(product);
    return Promise.resolve(withoutOwner(product));
  }

  update(
    organizationId: string,
    id: string,
    input: UpdateProduct,
    beforeScope: ProductScope,
  ): Promise<Product | null> {
    const found = this.products.find((p) => p.id === id && p.organizationId === organizationId);
    if (!found) {
      return Promise.resolve(null);
    }
    if (input.scope !== undefined) {
      assertScopeUnchanged(beforeScope, found.scope);
      this.checkBranches(organizationId, input.scope, found.scope.branchIds);
    }
    Object.assign(found, input);
    return Promise.resolve(withoutOwner(found));
  }

  setModifierGroups(organizationId: string, id: string, ids: string[]): Promise<Product | null> {
    const found = this.products.find((p) => p.organizationId === organizationId && p.id === id);
    if (!found) {
      return Promise.resolve(null);
    }
    found.modifierGroupIds = [...ids];
    return Promise.resolve(withoutOwner(found));
  }

  setOptions(
    organizationId: string,
    id: string,
    options: UpdateProductOptions,
    validate: (product: Product) => void,
  ): Promise<Product | null> {
    const product = this.products.find(
      (item) => item.id === id && item.organizationId === organizationId,
    );
    if (!product) {
      return Promise.resolve(null);
    }
    validate(product);
    product.optionGroupIds = options.optionGroupIds;
    product.variants = product.variants.map((row) => ({
      ...row,
      optionValues:
        options.variants.find((variant) => variant.id === row.id)?.optionValues ?? row.optionValues,
    }));
    return Promise.resolve(withoutOwner(product));
  }

  addVariant(
    organizationId: string,
    productId: string,
    input: VariantInput,
    validate: (product: Product) => void,
  ): Promise<Variant | null> {
    const found = this.products.find(
      (p) => p.id === productId && p.organizationId === organizationId,
    );
    if (!found) {
      return Promise.resolve(null);
    }
    try {
      validate(found);
      this.assertUnique(organizationId, [input]);
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error('unknown'));
    }
    const variant: Variant = {
      id: nextTestId(),
      sku: input.sku,
      barcode: input.barcode,
      optionValues: input.optionValues,
      basePrice: input.basePrice,
      isActive: true,
      sort: found.variants.length,
    };
    found.variants.push(variant);
    return Promise.resolve(variant);
  }

  updateVariant(
    organizationId: string,
    productId: string,
    variantId: string,
    input: UpdateVariant,
  ): Promise<Variant | null> {
    const found = this.products.find(
      (p) => p.id === productId && p.organizationId === organizationId,
    );
    const variant = found?.variants.find((candidate) => candidate.id === variantId);
    if (!variant) {
      return Promise.resolve(null);
    }
    Object.assign(variant, input);
    return Promise.resolve(variant);
  }
}
