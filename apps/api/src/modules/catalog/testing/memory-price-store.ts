import {
  COMMON_PRICE_SCOPE,
  priceBookStatus,
  type PriceBook,
  type CreatePriceBook,
  type PriceBookItem,
  type VariantPriceBook,
  type CursorQuery,
  type PriceBookListRow,
  type PriceDraft,
  type PriceLine,
  type PriceVariant,
  type PriceVariantQuery,
  type PriceConflict,
} from '@shopflow/contracts';

import type { PriceListFilter, PriceStore, SimulationFilter } from '@/modules/catalog/prices.types';
import { normalizeProductSearch } from '@/modules/catalog/product-search';

import type { MemoryOptionGroupStore } from './memory-option-group-store';
import type { MemoryProductStore } from './memory-product-store';
import { nextTestId } from './test-ids';

export const TEST_BRANCH = nextTestId();

function visible(book: PriceBook, branches?: readonly string[]): boolean {
  return book.branchId === null || branches === undefined || branches.includes(book.branchId);
}

function overlap(a: PriceBook, b: PriceBook): boolean {
  const beforeEnd = (from: string | null, to: string | null): boolean =>
    from === null || to === null || Date.parse(from) < Date.parse(to);
  return (
    a.isActive &&
    b.isActive &&
    beforeEnd(a.validFrom, b.validTo) &&
    beforeEnd(b.validFrom, a.validTo)
  );
}
function matchesBranch(book: PriceBook, branchId?: string): boolean {
  return (
    branchId === undefined ||
    (branchId === COMMON_PRICE_SCOPE ? book.branchId === null : book.branchId === branchId)
  );
}

export class MemoryPriceStore implements PriceStore {
  private readonly books = new Map<string, PriceBook>();
  private readonly rows = new Map<string, Map<string, PriceBookItem>>();
  constructor(
    private readonly products: MemoryProductStore,
    private readonly options: MemoryOptionGroupStore,
  ) {}
  private owned(org: string): PriceBook[] {
    return [...this.books]
      .filter(([key]) => key.startsWith(org))
      .map(([, book]) => book)
      .sort((a, b) => a.id.localeCompare(b.id));
  }
  async list(
    org: string,
    { page, now, branches }: PriceListFilter,
  ): Promise<{ rows: PriceBookListRow[]; total: number }> {
    const { cursor, limit, status, q, branchId } = page;
    const source = this.owned(org);
    const matches = source
      .filter((book) => visible(book, branches) && matchesBranch(book, branchId))
      .filter((book) => status === undefined || priceBookStatus(book, now) === status)
      .filter(
        (book) =>
          q === undefined || normalizeProductSearch(book.name).includes(normalizeProductSearch(q)),
      );
    const rows = await Promise.all(
      matches
        .filter((book) => book.id > (cursor ?? ''))
        .slice(0, limit + 1)
        .map(async (book) => ({
          ...book,
          itemCount: this.rows.get(org + book.id)?.size ?? 0,
          status: priceBookStatus(book, now),
          conflict: await this.conflict(org, book, source),
        })),
    );
    return { rows, total: matches.length };
  }
  private async conflict(
    org: string,
    book: PriceBook,
    books: PriceBook[],
  ): Promise<PriceConflict | null> {
    const rows = this.rows.get(org + book.id);
    const candidates = books.filter(
      (other) =>
        other.id !== book.id &&
        other.branchId === book.branchId &&
        other.priority === book.priority &&
        overlap(other, book),
    );
    for (const other of candidates) {
      const shared = [...(this.rows.get(org + other.id)?.keys() ?? [])].find((variantId) =>
        rows?.has(variantId),
      );
      const sku = shared
        ? (await this.variantViews(org)).find(({ variantId }) => variantId === shared)?.sku
        : undefined;
      if (sku) {
        return { id: other.id, name: other.name, sku };
      }
    }
    return null;
  }
  find(org: string, id: string): Promise<PriceBook | null> {
    return Promise.resolve(this.books.get(org + id) ?? null);
  }
  create(org: string, input: CreatePriceBook): Promise<PriceBook> {
    const book = { ...input, id: nextTestId() };
    this.books.set(org + book.id, book);
    this.rows.set(org + book.id, new Map());
    return Promise.resolve(book);
  }
  replace(org: string, before: PriceBook, input: CreatePriceBook): Promise<PriceBook> {
    const book = { ...input, id: before.id };
    this.books.set(org + book.id, book);
    return Promise.resolve(book);
  }
  async saveDraft(
    org: string,
    { book, upserts, removed }: PriceDraft,
    before?: PriceBook,
  ): Promise<PriceBook> {
    const saved = before ? await this.replace(org, before, book) : await this.create(org, book);
    await this.put(org, saved, upserts);
    for (const id of removed) {
      await this.remove(org, saved, id);
    }
    return saved;
  }
  branch(org: string, id: string): Promise<boolean> {
    return this.products.branchExists(org, id);
  }
  variants(org: string, ids: string[]): Promise<{ basePrice: number }[]> {
    return Promise.resolve(this.products.variants(org).filter((v) => ids.includes(v.id)));
  }
  private async variantViews(org: string, categoryId?: string): Promise<PriceVariant[]> {
    const products = this.products.priceProducts(org, categoryId);
    const groups = await this.options.findMany(
      org,
      products.flatMap(({ optionGroupIds }) => optionGroupIds),
    );
    const labels = new Map(
      groups.flatMap(({ values }) => values.map(({ id, label }) => [id, label])),
    );
    return products.flatMap(({ name, variants }) =>
      variants.map(({ id, sku, basePrice, optionValues }) => ({
        variantId: id,
        sku,
        basePrice,
        productName: name,
        optionLabel: Object.values(optionValues)
          .map((value) => labels.get(value) ?? '')
          .join(' / '),
      })),
    );
  }
  async variantPage(
    org: string,
    { q, categoryId, cursor, limit }: PriceVariantQuery,
  ): Promise<PriceVariant[]> {
    const search = normalizeProductSearch(q ?? '');
    const variants = await this.variantViews(org, categoryId);
    return variants
      .filter((variant) => variant.variantId > (cursor ?? ''))
      .filter(
        ({ sku, productName }) =>
          sku.toLowerCase().includes(search) ||
          normalizeProductSearch(productName).includes(search),
      )
      .sort((a, b) => a.variantId.localeCompare(b.variantId))
      .slice(0, limit + 1);
  }
  async variantSkus(org: string, skus: string[]): Promise<PriceVariant[]> {
    const folded = new Set(skus.map((sku) => sku.toUpperCase()));
    return (await this.variantViews(org)).filter(({ sku }) => folded.has(sku.toUpperCase()));
  }
  async items(org: string, id: string, { cursor, limit }: CursorQuery): Promise<PriceLine[]> {
    const items = this.rows.get(org + id);
    return (await this.variantViews(org))
      .flatMap((variant) => {
        const row = items?.get(variant.variantId);
        return row && row.variantId > (cursor ?? '') ? [{ ...variant, price: row.price }] : [];
      })
      .sort((a, b) => a.variantId.localeCompare(b.variantId))
      .slice(0, limit + 1);
  }
  put(org: string, { id }: PriceBook, items: PriceBookItem[]): Promise<void> {
    for (const item of items) {
      this.rows.get(org + id)?.set(item.variantId, item);
    }
    return Promise.resolve();
  }
  remove(org: string, { id }: PriceBook, variantId: string): Promise<boolean> {
    return Promise.resolve(this.rows.get(org + id)?.delete(variantId) ?? false);
  }
  candidates(org: string, variantId: string, branchId: string): Promise<VariantPriceBook[]> {
    return Promise.resolve(
      this.owned(org)
        .filter((book) => book.isActive && visible(book, [branchId]))
        .flatMap((book) => {
          const item = this.rows.get(org + book.id)?.get(variantId);
          return item ? [{ ...book, price: item.price }] : [];
        }),
    );
  }
  simulation(
    org: string,
    { cursor, limit, branches, variantId, winnerId }: SimulationFilter,
  ): Promise<(PriceBook & { price: number | null })[]> {
    return Promise.resolve(
      this.owned(org)
        .filter(
          (book) => book.id !== winnerId && book.id > (cursor ?? '') && visible(book, branches),
        )
        .slice(0, limit + 1)
        .map((book) => ({
          ...book,
          price: this.rows.get(org + book.id)?.get(variantId)?.price ?? null,
        })),
    );
  }
}
