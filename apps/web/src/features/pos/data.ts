import {
  type PosTable,
  splitResultSchema,
  type SplitResult,
  type SplitOrderLine,
  type MergeOrder,
  type TransferOrder,
  PAGE_SIZE_MAX,
  orderSchema,
  orderPageSchema,
  tablePageSchema,
  productPageSchema,
  categorySchema,
  modifierGroupPageSchema,
  optionGroupPageSchema,
  resolvedPriceSchema,
  type AddOrderItem,
  type UpdateOrderItem,
  type Order,
} from '@shopflow/contracts';
import type { z } from 'zod';

import { getJson, postJson, patchJson, deleteJson } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';
export type Access = { token: string; userId: string };
type Request = { token: string; signal: AbortSignal };
export const orders = API_PREFIX + '/orders';
export const branchesPath = API_PREFIX + '/branches';
const catalog = API_PREFIX + '/catalog';
export const tables = (branch: string): string => API_PREFIX + '/branches/' + branch + '/tables';
export const orderPath = (id: string): string => orders + '/' + id;
export async function pages<T>(
  path: string,
  schema: z.ZodType<{ items: T[]; nextCursor: string | null }, z.ZodTypeDef, unknown>,
  request: Request,
  filters: Record<string, string> = {},
): Promise<T[]> {
  const params = new URLSearchParams({ ...filters, limit: String(PAGE_SIZE_MAX) });
  const results: T[] = [];
  for (;;) {
    const page = await getJson(path + '?' + params.toString(), schema, request);
    results.push(...page.items);
    if (!page.nextCursor) {
      return results;
    }
    params.set('cursor', page.nextCursor);
  }
}
export async function floor(
  branchId: string,
  request: Request,
): Promise<{ tables: PosTable[]; orders: Order[] }> {
  const [list, queue] = await Promise.all([
    pages(tables(branchId), tablePageSchema, request),
    pages(orders, orderPageSchema, request, { branchId }),
  ]);
  return { tables: list.filter((x) => x.isActive), orders: queue };
}
export type MenuData = {
  products: z.infer<typeof productPageSchema>['items'];
  categories: z.infer<typeof categorySchema>[];
  groups: z.infer<typeof modifierGroupPageSchema>['items'];
  options: z.infer<typeof optionGroupPageSchema>['items'];
};
export async function menu(request: Request): Promise<MenuData> {
  const [products, categories, groups, options] = await Promise.all([
    pages(catalog + '/products', productPageSchema, request, { status: 'active' }),
    getJson(catalog + '/categories', categorySchema.array(), request),
    pages(catalog + '/modifier-groups', modifierGroupPageSchema, request),
    pages(catalog + '/option-groups', optionGroupPageSchema, request),
  ]);
  return {
    products: products
      .map((p) => ({ ...p, variants: p.variants.filter((v) => v.isActive) }))
      .filter((p) => p.variants.length),
    categories,
    groups,
    options,
  };
}
export function price(
  access: Access,
  branch: string,
  id: string,
): {
  queryKey: string[];
  queryFn: (ctx: { signal: AbortSignal }) => Promise<{ price: number; priceBookId: string | null }>;
} {
  const path = catalog + '/variants/' + id + '/price?branchId=' + branch;
  return {
    queryKey: [path, access.userId],
    queryFn: ({ signal }) => getJson(path, resolvedPriceSchema, { token: access.token, signal }),
  };
}
export type Change =
  | Omit<TransferOrder, 'version'>
  | Omit<MergeOrder, 'version'>
  | { items: SplitOrderLine[] }
  | { add: AddOrderItem }
  | { edit: string; values: UpdateOrderItem }
  | { remove: string }
  | { reason: string }
  | { send: true };
export function change(order: Order, token: string, action: Change): Promise<Order | SplitResult> {
  const path = orderPath(order.id);
  const items = path + '/items';
  const version = order.version;
  if ('items' in action) {
    return postJson(path + '/split', splitResultSchema, { token, body: { version, ...action } });
  }
  if ('tableId' in action || 'sourceOrderId' in action) {
    return postJson(path + ('tableId' in action ? '/transfer' : '/merge'), orderSchema, {
      token,
      body: { version, ...action },
    });
  }
  if ('add' in action) {
    return postJson(items, orderSchema, { token, body: action.add });
  }
  if ('edit' in action) {
    return patchJson(items + '/' + action.edit, orderSchema, { token, body: action.values });
  }
  if ('remove' in action) {
    return deleteJson(
      items + '/' + action.remove + '?version=' + String(version),
      orderSchema,
      token,
    );
  }
  if ('reason' in action) {
    return postJson(path + '/cancel', orderSchema, {
      token,
      body: { version, reason: action.reason },
    });
  }
  return postJson(path + '/send', orderSchema, { token, body: { version } });
}
