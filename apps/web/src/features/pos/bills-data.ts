import { orderPageSchema, tablePageSchema, type Order, type PosTable } from '@shopflow/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { pages } from '@/lib/pages';

import { orders, tables, type Access } from './data';

export function useTables(
  { userId, token }: Access,
  branchId: string,
  enabled = true,
): UseQueryResult<PosTable[]> {
  return useQuery({
    queryKey: [tables(branchId), userId, 'list'],
    queryFn: ({ signal }) => pages(tables(branchId), tablePageSchema, { token, signal }),
    enabled,
    staleTime: 0,
  });
}
export function useOrders(
  { userId, token }: Access,
  branchId: string,
  tableId?: string,
): UseQueryResult<Order[]> {
  const filters: Record<string, string> = tableId ? { branchId, tableId } : { branchId };
  return useQuery({
    queryKey: [orders, userId, filters],
    queryFn: ({ signal }) => pages(orders, orderPageSchema, { token, signal }, filters),
    staleTime: 0,
  });
}
