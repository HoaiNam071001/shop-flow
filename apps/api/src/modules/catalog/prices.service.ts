import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  PERMISSIONS,
  createPriceBookSchema,
  resolvePrice,
  priceExclusion,
  type PriceBookListQuery,
  type PriceVariantQuery,
  type PriceVariantPage,
  type PriceSkuQuery,
  type PriceSkuResult,
  type PriceDraft,
  type PriceSimulation,
  type PriceSimulationQuery,
  type PriceBook,
  type CreatePriceBook,
  type PriceBookItem,
  type CursorQuery,
  type PriceBookDetail,
  type PriceBookPage,
  type UpdatePriceBook,
  type ResolvedPrice,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { missingPriceResource, priceBookChanged } from './prices.errors';
import { PriceStore } from './prices.types';
function checkScope(auth: AuthContext, branchId: string | null, write: boolean): void {
  const scope = branchScopeFor(auth, write ? PERMISSIONS.CATALOG_MANAGE : PERMISSIONS.MENU_VIEW);
  if (branchId === null ? write && scope.kind !== 'all' : !isBranchInScope(scope, branchId)) {
    throw missingPriceResource();
  }
}
@Injectable()
export class PricesService {
  constructor(private readonly store: PriceStore) {}
  private async checkBranch(org: string, id: string | null): Promise<void> {
    if (id !== null && !(await this.store.branch(org, id))) {
      throw missingPriceResource();
    }
  }
  private async book(auth: AuthContext, id: string, write = true): Promise<PriceBook> {
    const org = auth.organizationId;
    const book = await this.store.find(org, id);
    if (!book) {
      throw missingPriceResource();
    }
    checkScope(auth, book.branchId, write);
    return book;
  }
  async list(auth: AuthContext, page: PriceBookListQuery): Promise<PriceBookPage> {
    const scope = branchScopeFor(auth, PERMISSIONS.MENU_VIEW);
    const now = new Date();
    const { rows, total } = await this.store.list(auth.organizationId, {
      page,
      now,
      branches: scope.kind === 'all' ? undefined : scope.branchIds,
    });
    const items = rows.slice(0, page.limit);
    return {
      items,
      nextCursor: rows.length > page.limit ? (items.at(-1)?.id ?? null) : null,
      total,
      now: now.toISOString(),
    };
  }
  async get(auth: AuthContext, id: string, page: CursorQuery): Promise<PriceBookDetail> {
    const org = auth.organizationId;
    const book = await this.book(auth, id, false);
    const rows = await this.store.items(org, id, page);
    const items = rows.slice(0, page.limit);
    return {
      ...book,
      items,
      nextCursor: rows.length > page.limit ? (items.at(-1)?.variantId ?? null) : null,
    };
  }
  async create(auth: AuthContext, input: CreatePriceBook): Promise<PriceBook> {
    const org = auth.organizationId;
    checkScope(auth, input.branchId, true);
    await this.checkBranch(org, input.branchId);
    return this.store.create(org, input);
  }
  async update(auth: AuthContext, id: string, input: UpdatePriceBook): Promise<PriceBook> {
    const org = auth.organizationId;
    const before = await this.book(auth, id);
    const { id: bookId, ...fields } = before;
    const data = createPriceBookSchema.safeParse({ ...fields, ...input });
    if (!data.success) {
      throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Invalid validity interval', {
        status: HttpStatus.BAD_REQUEST,
      });
    }
    checkScope(auth, data.data.branchId, true);
    await this.checkBranch(org, data.data.branchId);
    const saved = await this.store.replace(org, { ...fields, id: bookId }, data.data);
    if (!saved) {
      throw priceBookChanged();
    }
    return saved;
  }
  async put(auth: AuthContext, id: string, items: PriceBookItem[]): Promise<void> {
    const org = auth.organizationId;
    const book = await this.book(auth, id);
    await this.checkVariants(org, items);
    await this.store.put(org, book, items);
  }
  private async checkVariants(org: string, items: PriceBookItem[]): Promise<void> {
    if (items.length === 0) {
      return;
    }
    const variants = await this.store.variants(
      org,
      items.map((item) => item.variantId),
    );
    if (variants.length !== items.length) {
      throw missingPriceResource();
    }
  }
  async draft(auth: AuthContext, draft: PriceDraft, id?: string): Promise<PriceBook> {
    const org = auth.organizationId;
    const before = id === undefined ? undefined : await this.book(auth, id);
    checkScope(auth, draft.book.branchId, true);
    await this.checkBranch(org, draft.book.branchId);
    await this.checkVariants(org, draft.upserts);
    const saved = await this.store.saveDraft(org, draft, before);
    if (!saved) {
      throw priceBookChanged();
    }
    return saved;
  }
  async variantPage(auth: AuthContext, query: PriceVariantQuery): Promise<PriceVariantPage> {
    const rows = await this.store.variantPage(auth.organizationId, query);
    const items = rows.slice(0, query.limit);
    return {
      items,
      nextCursor: rows.length > query.limit ? (items.at(-1)?.variantId ?? null) : null,
    };
  }
  async resolveSkus(auth: AuthContext, { skus }: PriceSkuQuery): Promise<PriceSkuResult> {
    const found = await this.store.variantSkus(auth.organizationId, skus);
    const exact = new Map(found.map((variant) => [variant.sku, variant]));
    const folded = new Map<string, (typeof found)[number] | null>();
    for (const variant of found) {
      const key = variant.sku.toUpperCase();
      folded.set(key, folded.has(key) ? null : variant);
    }
    const result: PriceSkuResult = { items: [], missing: [] };
    for (const sku of new Set(skus)) {
      const variant = exact.get(sku) ?? folded.get(sku.toUpperCase());
      if (variant) {
        result.items.push({ ...variant, requestedSku: sku });
      } else {
        result.missing.push(sku);
      }
    }
    return result;
  }
  async remove(auth: AuthContext, id: string, variantId: string): Promise<void> {
    const org = auth.organizationId;
    const book = await this.book(auth, id);
    if (!(await this.store.remove(org, book, variantId))) {
      throw missingPriceResource();
    }
  }
  async simulate(
    auth: AuthContext,
    id: string,
    query: PriceSimulationQuery,
  ): Promise<PriceSimulation> {
    const { branchId, at, cursor, limit } = query;
    const org = auth.organizationId;
    const { basePrice, candidates } = await this.resolutionInputs(auth, id, branchId);
    const result = resolvePrice(basePrice, candidates, branchId, new Date(at));
    const winner = candidates.find((candidate) => candidate.id === result.priceBookId);
    const scope = branchScopeFor(auth, PERMISSIONS.MENU_VIEW);
    const rows = await this.store.simulation(org, {
      cursor,
      limit,
      variantId: id,
      winnerId: result.priceBookId,
      branches: scope.kind === 'all' ? undefined : scope.branchIds,
    });
    const items = rows.slice(0, limit).map((book) => ({
      id: book.id,
      name: book.name,
      reason: priceExclusion(book, winner, query),
    }));
    return {
      ...result,
      winnerName: winner?.name ?? null,
      items,
      nextCursor: rows.length > limit ? (items.at(-1)?.id ?? null) : null,
    };
  }
  async resolve(auth: AuthContext, id: string, branchId: string): Promise<ResolvedPrice> {
    const { basePrice, candidates } = await this.resolutionInputs(auth, id, branchId);
    return resolvePrice(basePrice, candidates, branchId, new Date());
  }
  private async resolutionInputs(auth: AuthContext, id: string, branchId: string) {
    const org = auth.organizationId;
    checkScope(auth, branchId, false);
    await this.checkBranch(org, branchId);
    const [variant] = await this.store.variants(org, [id]);
    if (!variant) {
      throw missingPriceResource();
    }
    return {
      basePrice: variant.basePrice,
      candidates: await this.store.candidates(org, id, branchId),
    };
  }
}
