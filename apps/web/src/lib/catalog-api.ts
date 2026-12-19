import { API_PREFIX } from '@/lib/api-constants';

/** Every catalog endpoint lives under the versioned API prefix. */
export const CATALOG_API = `${API_PREFIX}/catalog`;

export const PRODUCT_TYPES_PATH = `${CATALOG_API}/product-types`;
