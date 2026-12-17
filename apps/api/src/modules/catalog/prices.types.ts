import type {
  PriceBook,
  CreatePriceBook,
  PriceBookItem,
  VariantPriceBook,
  CursorQuery,
} from '@shopflow/contracts';

export abstract class PriceStore {
  abstract list(org: string, page: CursorQuery, branches?: readonly string[]): Promise<PriceBook[]>;
  abstract find(org: string, id: string): Promise<PriceBook | null>;
  abstract create(org: string, input: CreatePriceBook): Promise<PriceBook>;
  abstract replace(
    org: string,
    before: PriceBook,
    input: CreatePriceBook,
  ): Promise<PriceBook | null>;
  abstract branch(org: string, id: string): Promise<boolean>;
  abstract variants(org: string, ids: string[]): Promise<{ basePrice: number }[]>;
  abstract items(org: string, id: string, page: CursorQuery): Promise<PriceBookItem[]>;
  abstract put(org: string, id: string, items: PriceBookItem[]): Promise<void>;
  abstract remove(org: string, id: string, variantId: string): Promise<boolean>;
  abstract candidates(
    org: string,
    variantId: string,
    branchId: string,
  ): Promise<VariantPriceBook[]>;
}
