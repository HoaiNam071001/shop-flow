export { PRODUCTS_PATH as products, OPTION_GROUPS_PATH as groups } from '@/lib/catalog-api';
export { all } from '@/lib/cursor-pages';

export type Access = { token: string; userId: string; manage: boolean; branchIds?: string[] };
