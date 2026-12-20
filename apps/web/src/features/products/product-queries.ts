import {
  optionGroupPageSchema,
  productListQuerySchema,
  productPageSchema,
  productSchema,
  productTypePageSchema,
  type Branch,
  type Category,
  type OptionGroup,
  type Product,
  type ProductListQuery,
  type ProductType,
} from '@shopflow/contracts';
import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { getJson } from '@/lib/api-client';
import { useBranches } from '@/lib/branches';
import {
  OPTION_GROUPS_PATH,
  PRODUCTS_PATH,
  PRODUCT_TYPES_PATH,
  productPath,
} from '@/lib/catalog-api';
import { useCategories } from '@/lib/categories-query';
import { all } from '@/lib/cursor-pages';

import type { ProductAccess } from './product-access';

type Lookups = {
  types: UseQueryResult<ProductType[]>;
  categories: UseQueryResult<Category[]>;
  branches: UseQueryResult<Branch[]>;
};
type ProductPage = { items: Product[]; nextCursor: string | null };

export function useProductLookups(access: ProductAccess): Lookups {
  const { token, userId } = access;
  return {
    types: useQuery({
      queryKey: [PRODUCT_TYPES_PATH, userId],
      queryFn: ({ signal }) => all(PRODUCT_TYPES_PATH, productTypePageSchema, { token, signal }),
    }),
    categories: useCategories(access),
    branches: useBranches(access),
  };
}

export function useOptionGroups(
  { token, userId }: ProductAccess,
  enabled: boolean,
): UseQueryResult<OptionGroup[]> {
  return useQuery({
    queryKey: [OPTION_GROUPS_PATH, userId],
    queryFn: ({ signal }) => all(OPTION_GROUPS_PATH, optionGroupPageSchema, { token, signal }),
    enabled,
  });
}

export function useProduct({ token, userId }: ProductAccess, id?: string): UseQueryResult<Product> {
  return useQuery({
    queryKey: [PRODUCTS_PATH, userId, id],
    queryFn: ({ signal }) => getJson(productPath(id ?? ''), productSchema, { token, signal }),
    enabled: id !== undefined,
  });
}

function queryParams(values: Record<string, string | number | undefined>): URLSearchParams {
  return new URLSearchParams(
    Object.entries(values).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, String(value)]],
    ),
  );
}

export function useProductList(
  { token, userId }: ProductAccess,
  filter: ProductListQuery,
): UseInfiniteQueryResult<InfiniteData<ProductPage>> {
  return useInfiniteQuery({
    queryKey: [PRODUCTS_PATH, userId, 'list', filter],
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => {
      const values = productListQuerySchema.parse({ ...filter, cursor: pageParam || undefined });
      const params = queryParams(values);
      return getJson(`${PRODUCTS_PATH}?${params.toString()}`, productPageSchema, { token, signal });
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
