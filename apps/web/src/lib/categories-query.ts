import { categorySchema, type Category } from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';

import { getJson } from '@/lib/api-client';
import { CATEGORIES_PATH } from '@/lib/catalog-api';

export type CategoriesCaller = { token: string; userId: string };

export const categoriesKey = (userId: string): readonly [string, string] => [
  CATEGORIES_PATH,
  userId,
];

export function useCategories({
  token,
  userId,
}: CategoriesCaller): ReturnType<typeof useQuery<Category[]>> {
  return useQuery({
    queryKey: categoriesKey(userId),
    queryFn: ({ signal }) => getJson(CATEGORIES_PATH, categorySchema.array(), { token, signal }),
  });
}
