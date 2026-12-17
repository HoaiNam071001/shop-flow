import type {
  PriceBook,
  CreatePriceBook,
  PriceBookItem,
  VariantPriceBook,
  CursorQuery,
} from '@shopflow/contracts';

import type { PriceStore } from '@/modules/catalog/prices.types';

import type { MemoryProductStore } from './memory-product-store';
import { nextTestId } from './test-ids';

export const TEST_BRANCH = nextTestId();
export class MemoryPriceStore implements PriceStore {
  private readonly books = new Map<string, PriceBook>();
  private readonly rows = new Map<string, Map<string, PriceBookItem>>();
  constructor(
    private readonly products: MemoryProductStore,
    private readonly owner: string,
    private readonly branchId: string,
  ) {}
  list(
    org: string,
    { cursor, limit }: CursorQuery,
    branches?: readonly string[],
  ): Promise<PriceBook[]> {
    return Promise.resolve(
      [...this.books.entries()]
        .filter(
          ([key, book]) =>
            (book.branchId === null || !branches || branches.includes(book.branchId)) &&
            key.startsWith(org) &&
            book.id > (cursor ?? ''),
        )
        .map(([, book]) => book)
        .slice(0, limit + 1),
    );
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
  branch(org: string, id: string): Promise<boolean> {
    return Promise.resolve(org === this.owner && id === this.branchId);
  }
  variants(org: string, ids: string[]): Promise<{ basePrice: number }[]> {
    return Promise.resolve(this.products.variants(org).filter((v) => ids.includes(v.id)));
  }
  items(org: string, id: string, { cursor, limit }: CursorQuery): Promise<PriceBookItem[]> {
    return Promise.resolve(
      Array.from(this.rows.get(org + id)?.values() ?? [])
        .filter((item) => item.variantId > (cursor ?? ''))
        .sort((a, b) => a.variantId.localeCompare(b.variantId))
        .slice(0, limit + 1),
    );
  }
  put(org: string, id: string, items: PriceBookItem[]): Promise<void> {
    for (const item of items) {
      this.rows.get(org + id)?.set(item.variantId, item);
    }
    return Promise.resolve();
  }
  remove(org: string, id: string, variantId: string): Promise<boolean> {
    return Promise.resolve(this.rows.get(org + id)?.delete(variantId) ?? false);
  }
  candidates(org: string, variantId: string): Promise<VariantPriceBook[]> {
    return Promise.resolve(
      [...this.books.values()].flatMap((book) => {
        const item = this.rows.get(org + book.id)?.get(variantId);
        return item ? [{ ...book, price: item.price }] : [];
      }),
    );
  }
}
