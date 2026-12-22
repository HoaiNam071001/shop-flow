import {
  NEEDS_PREP_BEHAVIOR,
  productTypePageSchema,
  type Category,
  type ProductType,
} from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';

import { PRODUCT_TYPES_PATH } from '@/lib/catalog-api';
import { useCategories } from '@/lib/categories-query';
import { all } from '@/lib/cursor-pages';

import type { StationsCaller } from './stations-api';

export type Lookups = {
  /** Active product types that need preparation, the only ones a station can take. */
  prepTypes: readonly ProductType[];
  categories: readonly Category[];
  names: { types: ReadonlyMap<string, string>; categories: ReadonlyMap<string, string> };
  pending: boolean;
  error: boolean;
};

const EMPTY_TYPES: readonly ProductType[] = [];
const EMPTY_CATEGORIES: readonly Category[] = [];

export function useLookups(caller: StationsCaller): Lookups {
  const { token, userId } = caller;
  const types = useQuery({
    queryKey: [PRODUCT_TYPES_PATH, userId, 'all'],
    queryFn: ({ signal }) => all(PRODUCT_TYPES_PATH, productTypePageSchema, { token, signal }),
  });
  const categoryList = useCategories(caller);
  const allTypes = types.data ?? EMPTY_TYPES;
  const categories = categoryList.data ?? EMPTY_CATEGORIES;
  return {
    prepTypes: allTypes.filter(
      (type) => type.isActive && type.behaviors[NEEDS_PREP_BEHAVIOR] === true,
    ),
    categories,
    names: {
      types: new Map(allTypes.map((type) => [type.id, type.name])),
      categories: new Map(categories.map((category) => [category.id, category.name])),
    },
    pending: types.isPending || categoryList.isPending,
    error: types.isError || categoryList.isError,
  };
}
