import {
  priceBookDetailSchema,
  priceBookListQuerySchema,
  priceBookPageSchema,
  priceSimulationSchema,
  priceVariantPageSchema,
  priceVariantQuerySchema,
  type PriceBookListQuery,
  type PriceBookDetail,
  type PriceBookPage,
  type PriceSimulation,
  type PriceSimulationQuery,
  type PriceVariantPage,
  type PriceVariantQuery,
} from '@shopflow/contracts';
import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { getJson } from '@/lib/api-client';
import { CATALOG_API } from '@/lib/catalog-api';

import type { PriceBookAccess } from './price-book-access';

export const PRICE_BOOKS = `${CATALOG_API}/price-books`;
export const PRICE_VARIANTS = `${PRICE_BOOKS}/variants`;
export const priceBookPath = (id: string): string => `${PRICE_BOOKS}/${id}`;

type Caller = Pick<PriceBookAccess, 'userId' | 'token'>;
type CursorResult<Page> = UseInfiniteQueryResult<InfiniteData<Page, string>>;
type Filters<T> = Omit<T, 'cursor'>;

function withQuery(path: string, values: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams(
    Object.entries(values).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, String(value)]],
    ),
  );
  return query.size ? `${path}?${query.toString()}` : path;
}
export function usePriceBooks(
  { userId, token }: Caller,
  filters: Filters<PriceBookListQuery>,
): CursorResult<PriceBookPage> {
  return useInfiniteQuery({
    queryKey: [PRICE_BOOKS, userId, 'list', filters],
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => {
      const query = priceBookListQuerySchema.parse({ ...filters, cursor: pageParam || undefined });
      return getJson(withQuery(PRICE_BOOKS, query), priceBookPageSchema, { token, signal });
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
export function usePriceDetail(
  { userId, token }: Caller,
  id?: string,
): UseQueryResult<PriceBookDetail> {
  return useQuery({
    queryKey: [PRICE_BOOKS, userId, id],
    enabled: id !== undefined,
    queryFn: async ({ signal }) => {
      const path = priceBookPath(id ?? '');
      const first = await getJson(path, priceBookDetailSchema, { token, signal });
      const items = [...first.items];
      let cursor = first.nextCursor;
      while (cursor) {
        const page = await getJson(withQuery(path, { cursor }), priceBookDetailSchema, {
          token,
          signal,
        });
        items.push(...page.items);
        cursor = page.nextCursor;
      }
      return { ...first, items, nextCursor: null };
    },
  });
}
export function usePriceVariants(
  { userId, token }: Caller,
  filters: Filters<PriceVariantQuery>,
): CursorResult<PriceVariantPage> {
  return useInfiniteQuery({
    queryKey: [PRICE_VARIANTS, userId, filters],
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => {
      const query = priceVariantQuerySchema.parse({ ...filters, cursor: pageParam || undefined });
      return getJson(withQuery(PRICE_VARIANTS, query), priceVariantPageSchema, { token, signal });
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
type SimulationInput = Filters<PriceSimulationQuery> & { variantId: string };
export function usePriceSimulation(
  { userId, token }: Caller,
  input?: SimulationInput,
): CursorResult<PriceSimulation> {
  return useInfiniteQuery({
    queryKey: [PRICE_BOOKS, userId, 'simulation', input],
    enabled: input !== undefined,
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => {
      if (!input) {
        throw new Error('Price simulation input is required');
      }
      const { variantId, ...query } = input;
      const path = `${CATALOG_API}/variants/${variantId}/price-simulation`;
      return getJson(
        withQuery(path, { ...query, cursor: pageParam || undefined }),
        priceSimulationSchema,
        { token, signal },
      );
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
