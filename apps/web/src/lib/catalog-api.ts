import { API_PREFIX } from '@/lib/api-constants';

/** Every catalog endpoint lives under the versioned API prefix. */
export const CATALOG_API = `${API_PREFIX}/catalog`;

export const CATEGORIES_PATH = `${CATALOG_API}/categories`;
export const PRODUCT_TYPES_PATH = `${CATALOG_API}/product-types`;
export const MODIFIER_GROUPS_PATH = `${CATALOG_API}/modifier-groups`;
export const PRODUCTS_PATH = `${CATALOG_API}/products`;
export const OPTION_GROUPS_PATH = `${CATALOG_API}/option-groups`;

export function productPath(id: string): string {
  return `${PRODUCTS_PATH}/${id}`;
}
