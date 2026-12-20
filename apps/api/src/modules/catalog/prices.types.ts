import type {
  PriceBook,
  CreatePriceBook,
  PriceBookItem,
  VariantPriceBook,
  CursorQuery,
  PriceBookListRow,
  PriceBookListQuery,
  PriceDraft,
  PriceLine,
  PriceVariant,
  PriceVariantQuery,
} from '@shopflow/contracts';

export type PriceListFilter = { page: PriceBookListQuery; now: Date; branches?: readonly string[] };
export type SimulationFilter = CursorQuery & {
  variantId: string;
  branches?: readonly string[];
  winnerId: string | null;
};

export abstract class PriceStore {
  abstract list(
    org: string,
    filter: PriceListFilter,
  ): Promise<{ rows: PriceBookListRow[]; total: number }>;
  abstract simulation(
    org: string,
    filter: SimulationFilter,
  ): Promise<(PriceBook & { price: number | null })[]>;
  abstract variantPage(org: string, query: PriceVariantQuery): Promise<PriceVariant[]>;
  abstract variantSkus(org: string, skus: string[]): Promise<PriceVariant[]>;
  abstract saveDraft(org: string, draft: PriceDraft, before?: PriceBook): Promise<PriceBook | null>;
  abstract find(org: string, id: string): Promise<PriceBook | null>;
  abstract create(org: string, input: CreatePriceBook): Promise<PriceBook>;
  abstract replace(
    org: string,
    before: PriceBook,
    input: CreatePriceBook,
  ): Promise<PriceBook | null>;
  abstract branch(org: string, id: string): Promise<boolean>;
  abstract variants(org: string, ids: string[]): Promise<{ basePrice: number }[]>;
  abstract items(org: string, id: string, page: CursorQuery): Promise<PriceLine[]>;
  abstract put(org: string, book: PriceBook, items: PriceBookItem[]): Promise<void>;
  abstract remove(org: string, book: PriceBook, variantId: string): Promise<boolean>;
  abstract candidates(
    org: string,
    variantId: string,
    branchId: string,
  ): Promise<VariantPriceBook[]>;
}
