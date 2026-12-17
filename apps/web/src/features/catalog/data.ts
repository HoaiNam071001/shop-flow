import {
  categorySchema,
  modifierGroupPageSchema,
  type ModifierGroup,
  optionGroupPageSchema,
  productTypePageSchema,
  productSchema,
} from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';
import type { z } from 'zod';

import { getJson } from '@/lib/api-client';

import { CATALOG_API } from './catalog-api';
export type Access = { token: string; userId: string; manage: boolean; branchIds?: string[] };
export const products = `${CATALOG_API}/products`;
export const productPath = (id: string): string => `${products}/${id}`;
export const variantsPath = (id: string): string => `${productPath(id)}/variants`;
export const categories = `${CATALOG_API}/categories`;
const types = `${CATALOG_API}/product-types`;
export const groups = `${CATALOG_API}/option-groups`;
type Request = { token: string; signal: AbortSignal };
export async function all<T>(
  path: string,
  schema: z.ZodType<{ items: T[]; nextCursor: string | null }, z.ZodTypeDef, unknown>,
  options: Request,
): Promise<T[]> {
  const result: T[] = [];
  let url = path;
  while (url) {
    const page = await getJson(url, schema, options);
    result.push(...page.items);
    url =
      page.nextCursor === null
        ? ''
        : path + '?' + new URLSearchParams({ cursor: page.nextCursor }).toString();
  }
  return result;
}
export function useCategories({
  token,
  userId,
}: Access): ReturnType<typeof useQuery<z.infer<typeof categorySchema>[]>> {
  return useQuery({
    queryKey: [categories, userId],
    queryFn: ({ signal }) => getJson(categories, categorySchema.array(), { token, signal }),
  });
}
export async function editorData(id: string | undefined, options: Request): Promise<EditorData> {
  const [product, definitions, optionsList] = await Promise.all([
    id ? getJson(productPath(id), productSchema, options) : undefined,
    all(types, productTypePageSchema, options),
    all(groups, optionGroupPageSchema, options),
  ]);
  return {
    product,
    definitions: definitions.filter((d) => d.isActive || d.id === product?.productTypeId),
    optionsList,
  };
}
type EditorData = {
  product: z.infer<typeof productSchema> | undefined;
  definitions: z.infer<typeof productTypePageSchema>['items'];
  optionsList: z.infer<typeof optionGroupPageSchema>['items'];
};
export const modifierGroups = `${CATALOG_API}/modifier-groups`;
export function useModifierGroups({
  token,
  userId,
}: Access): ReturnType<typeof useQuery<ModifierGroup[]>> {
  return useQuery({
    queryKey: [modifierGroups, userId],
    queryFn: ({ signal }) => all(modifierGroups, modifierGroupPageSchema, { token, signal }),
  });
}

/** Shipped with the web app under `public/demo/`. */
export const EMPTY_PRODUCTS_ART = '/demo/empty/empty-product-list.svg';
