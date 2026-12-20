import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  PERMISSIONS,
  PRODUCT_STATUS_TRANSITIONS,
  VARIANTS_PER_PRODUCT_MAX,
  buildAttributesSchema,
  type CreateProduct,
  type OptionGroup,
  type Product,
  type ProductListQuery,
  type ProductType,
  type UpdateProduct,
  type UpdateProductOptions,
  type UpdateVariant,
  type Variant,
  type VariantInput,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { attributeFilter, type AttributeMatch } from './attribute-filter';
import {
  CATALOG_STORE,
  MODIFIER_GROUP_STORE,
  OPTION_GROUP_STORE,
  PRODUCT_STORE,
} from './catalog.constants';
import { type CatalogStore } from './catalog.types';
import type { ModifierGroupStore } from './modifier-groups.types';
import { type OptionGroupStore } from './option-groups.types';
import { checkScopeWrite } from './product-scope.rules';
import { type ProductStore } from './products.types';
import { replacementProblem, variantProblem } from './variant-rules';

export type ProductList = { items: Product[]; nextCursor: string | null };

const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });
const conflict = (message: string): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT });
const invalid = (message: string, details?: unknown): AppError =>
  new AppError(ERROR_CODES.VALIDATION_FAILED, message, { status: HttpStatus.BAD_REQUEST, details });

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCT_STORE) private readonly products: ProductStore,
    @Inject(CATALOG_STORE) private readonly catalog: CatalogStore,
    @Inject(OPTION_GROUP_STORE) private readonly groups: OptionGroupStore,
    @Inject(MODIFIER_GROUP_STORE) private readonly modifiers: ModifierGroupStore,
  ) {}

  async list(auth: AuthContext, query: ProductListQuery): Promise<ProductList> {
    const { organizationId } = auth;
    if (query.branchId !== undefined) {
      const grant = branchScopeFor(auth, PERMISSIONS.MENU_VIEW);
      if (
        !isBranchInScope(grant, query.branchId) ||
        !(await this.products.branchExists(organizationId, query.branchId))
      ) {
        throw notFound('Branch');
      }
    }
    const { cursor, limit, attributeKey, attributeValue, ...filter } = query;
    const attributes =
      attributeKey === undefined || attributeValue === undefined
        ? undefined
        : await this.attributeMatch(
            organizationId,
            filter.productTypeId,
            attributeKey,
            attributeValue,
          );
    const rows = await this.products.list(
      organizationId,
      { after: cursor, take: limit + 1 },
      { ...filter, attributes },
    );
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > limit && last ? last.id : null };
  }

  async get(organizationId: string, id: string): Promise<Product> {
    const product = await this.products.find(organizationId, id);
    if (!product) {
      throw notFound('Product');
    }
    return product;
  }

  async create(auth: AuthContext, input: CreateProduct): Promise<Product> {
    const { organizationId, userId } = auth;
    checkScopeWrite(auth, input.scope);
    const type = await this.activeType(organizationId, input.productTypeId);
    await this.assertCategory(organizationId, input.categoryId);
    const attributes = this.parseAttributes(type, input.attributes);
    const groups = await this.groupsFor(organizationId, input.optionGroupIds);
    const problem = variantProblem(groups, input.variants);
    if (problem) {
      throw invalid(problem);
    }
    return this.products.create(organizationId, userId, { ...input, attributes });
  }

  async update(auth: AuthContext, id: string, input: UpdateProduct): Promise<Product> {
    const { organizationId } = auth;
    const product = await this.get(organizationId, id);
    if (input.scope !== undefined) {
      checkScopeWrite(auth, product.scope);
      checkScopeWrite(auth, input.scope);
    }
    const attributes = await this.updatedAttributes(organizationId, product, input.attributes);
    if (input.categoryId !== undefined) {
      await this.assertCategory(organizationId, input.categoryId);
    }
    if (input.status !== undefined && input.status !== product.status) {
      this.assertCanChangeStatus(product, input.status);
    }
    const patch = attributes === undefined ? input : { ...input, attributes };
    const updated = await this.products.update(organizationId, id, patch, product.scope);
    if (!updated) {
      throw notFound('Product');
    }
    return updated;
  }

  async setModifierGroups(organizationId: string, id: string, ids: string[]): Promise<Product> {
    const groups = await this.modifiers.findMany(organizationId, ids);
    if (groups.length !== ids.length) {
      throw notFound('Modifier group');
    }
    const product = await this.products.setModifierGroups(organizationId, id, ids);
    if (!product) {
      throw notFound('Product');
    }
    return product;
  }

  async setOptions(
    organizationId: string,
    id: string,
    input: UpdateProductOptions,
  ): Promise<Product> {
    const groups = await this.groupsFor(organizationId, input.optionGroupIds);
    const product = await this.products.setOptions(organizationId, id, input, (current) => {
      const problem = replacementProblem(groups, current.variants, input.variants);
      if (problem) {
        throw invalid(problem);
      }
    });
    if (!product) {
      throw notFound('Product');
    }
    return product;
  }

  async addVariant(
    organizationId: string,
    productId: string,
    input: VariantInput,
  ): Promise<Variant> {
    const product = await this.get(organizationId, productId);
    const groups = await this.groupsFor(organizationId, product.optionGroupIds);
    const added = await this.products.addVariant(organizationId, productId, input, (current) => {
      this.checkNewVariant(current, groups, input);
    });
    if (!added) {
      throw notFound('Product');
    }
    return added;
  }

  private checkNewVariant(product: Product, groups: OptionGroup[], input: VariantInput): void {
    if (
      product.optionGroupIds.some((id) => !groups.some((group) => group.id === id)) ||
      product.optionGroupIds.length !== groups.length
    ) {
      throw conflict('Product option groups changed');
    }
    if (product.variants.length >= VARIANTS_PER_PRODUCT_MAX) {
      throw conflict('Too many variants on this product');
    }
    const problem = variantProblem(groups, [input], product.variants);
    if (problem) {
      throw invalid(problem);
    }
  }

  async updateVariant(
    organizationId: string,
    productId: string,
    variantId: string,
    input: UpdateVariant,
  ): Promise<Variant> {
    const updated = await this.products.updateVariant(organizationId, productId, variantId, input);
    if (!updated) {
      throw notFound('Variant');
    }
    return updated;
  }

  private async activeType(organizationId: string, id: string): Promise<ProductType> {
    const type = await this.catalog.findProductType(organizationId, id);
    if (!type) {
      throw notFound('Product type');
    }
    if (!type.isActive) {
      throw conflict('This product type is no longer in use');
    }
    return type;
  }

  private async assertCategory(organizationId: string, id: string | null): Promise<void> {
    if (id !== null && !(await this.products.categoryExists(organizationId, id))) {
      throw notFound('Category');
    }
  }

  private async attributeMatch(
    organizationId: string,
    productTypeId: string | undefined,
    key: string,
    raw: string,
  ): Promise<AttributeMatch> {
    const type = productTypeId
      ? await this.catalog.findProductType(organizationId, productTypeId)
      : null;
    if (!type) {
      throw notFound('Product type');
    }
    const result = attributeFilter(type.attributes, key, raw);
    if ('problem' in result) {
      throw invalid(result.problem, [{ path: 'attributeValue', message: result.problem }]);
    }
    return result.match;
  }

  private async updatedAttributes(
    organizationId: string,
    product: Product,
    attributes: UpdateProduct['attributes'],
  ): Promise<UpdateProduct['attributes']> {
    if (attributes === undefined) {
      return undefined;
    }
    const type = await this.catalog.findProductType(organizationId, product.productTypeId);
    return this.parseAttributes(type, attributes);
  }

  private parseAttributes(
    type: ProductType | null,
    attributes: Record<string, unknown>,
  ): Record<string, unknown> {
    if (!type) {
      throw notFound('Product type');
    }
    const result = buildAttributesSchema(type.attributes).safeParse(attributes);
    if (!result.success) {
      throw invalid('Attributes do not match the product type', result.error.issues);
    }
    return result.data;
  }

  private async groupsFor(organizationId: string, ids: readonly string[]): Promise<OptionGroup[]> {
    if (new Set(ids).size !== ids.length) {
      throw invalid('An option group is listed twice');
    }
    const found = await this.groups.findMany(organizationId, ids);
    if (found.length !== ids.length) {
      throw notFound('Option group');
    }
    return found;
  }

  private assertCanChangeStatus(product: Product, next: Product['status']): void {
    if (!PRODUCT_STATUS_TRANSITIONS[product.status].includes(next)) {
      throw conflict(`A ${product.status} product cannot become ${next}`);
    }
    if (next === 'active' && !product.variants.some((variant) => variant.isActive)) {
      throw conflict('A product needs at least one active variant to go on sale');
    }
  }
}
