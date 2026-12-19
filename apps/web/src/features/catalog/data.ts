import { optionGroupPageSchema, productTypePageSchema, productSchema } from '@shopflow/contracts';
import type { z } from 'zod';

import { getJson } from '@/lib/api-client';
import { CATALOG_API, PRODUCT_TYPES_PATH } from '@/lib/catalog-api';
import { all, type CursorRequest } from '@/lib/cursor-pages';

export type Access = { token: string; userId: string; manage: boolean; branchIds?: string[] };
export const products = `${CATALOG_API}/products`;
export const productPath = (id: string): string => `${products}/${id}`;
export const variantsPath = (id: string): string => `${productPath(id)}/variants`;
export const groups = `${CATALOG_API}/option-groups`;
export { all } from '@/lib/cursor-pages';
export async function editorData(
  id: string | undefined,
  options: CursorRequest,
): Promise<EditorData> {
  const [product, definitions, optionsList] = await Promise.all([
    id ? getJson(productPath(id), productSchema, options) : undefined,
    all(PRODUCT_TYPES_PATH, productTypePageSchema, options),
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
export { MODIFIER_GROUPS_PATH as modifierGroups } from '@/lib/catalog-api';
export { useModifierGroups } from '@/lib/modifier-groups-query';

/** Shipped with the web app under `public/demo/`. */
export const EMPTY_PRODUCTS_ART = '/demo/empty/empty-product-list.svg';
