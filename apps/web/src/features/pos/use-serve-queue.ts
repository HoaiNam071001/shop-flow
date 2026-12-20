import {
  DEFAULT_ORDER_FLOW,
  ERROR_CODES,
  isOrderStatusEnabled,
  orderPageSchema,
  orderSchema,
  type Order,
  type OrderFlow,
} from '@shopflow/contracts';
import { useMutation, useQueries } from '@tanstack/react-query';

import { useTables } from '@/features/pos/bills-data';
import { orders, orderPath, type Access } from '@/features/pos/data';
import { ApiRequestError, postJson } from '@/lib/api-client';
import { useBranches } from '@/lib/branches';
import { pages } from '@/lib/pages';

const REFRESH_MS = 15_000;
const QUEUE_STATUSES = ['ready', 'in_progress', 'confirmed'] as const;

function useOrderLists({ token, userId }: Access, branchId: string, flow: OrderFlow) {
  const statuses = isOrderStatusEnabled(flow, 'served') ? QUEUE_STATUSES : [];
  return useQueries({
    queries: statuses.map((status) => ({
      queryKey: [orders, userId, { branchId, status }],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        pages(orders, orderPageSchema, { token, signal }, { branchId, status }),
      // Orders can remain in a disabled step after a settings change. Poll it only while occupied.
      refetchInterval: ({ state }: { state: { data: Order[] | undefined } }) =>
        isOrderStatusEnabled(flow, status) || (state.data?.length ?? 0) > 0 ? REFRESH_MS : false,
      staleTime: 0,
    })),
  });
}

function isStepDisabled(error: unknown): boolean {
  return error instanceof ApiRequestError && error.code === ERROR_CODES.ORDER_STEP_DISABLED;
}

function isServeConflict(error: unknown): boolean {
  return (
    isStepDisabled(error) ||
    (error instanceof ApiRequestError && error.code === ERROR_CODES.ORDER_VERSION_CONFLICT)
  );
}

function useQueue(access: Access, branchId: string, flow: OrderFlow) {
  const enabled = isOrderStatusEnabled(flow, 'served');
  const tables = useTables(access, branchId, enabled);
  const lists = useOrderLists(access, branchId, flow);
  const queries = [tables, ...lists];
  const refresh = async () => {
    await Promise.all(queries.map((query) => query.refetch()));
  };
  return {
    enabled,
    tables: tables.data ?? [],
    orders: lists.flatMap((query) => query.data ?? []),
    refresh,
    fetching: queries.some((query) => query.isFetching),
    loading: queries.some((query) => query.isPending),
    failed: queries.some((query) => query.isError),
  };
}

export function useServeQueue(access: Access, branchId: string): ServeQueue {
  const branches = useBranches(access, { refetchOnMount: false });
  const branch = branches.data?.find((entry) => entry.id === branchId);
  const flow = (branches.isError ? undefined : branch?.orderFlow) ?? DEFAULT_ORDER_FLOW;
  const queue = useQueue(access, branchId, flow);
  const mutation = useMutation({
    mutationFn: ({ id, version }: Order) =>
      postJson(orderPath(id) + '/status', orderSchema, {
        token: access.token,
        body: { version, status: 'served' },
      }),
    onSuccess: queue.refresh,
    onError: async (error) => {
      if (isStepDisabled(error)) {
        await Promise.all([queue.refresh(), branches.refetch()]);
      } else if (isServeConflict(error)) {
        await queue.refresh();
      }
    },
  });
  const changed = isServeConflict(mutation.error);
  return {
    ...queue,
    flow,
    serve: mutation.mutate,
    busy: mutation.isPending || queue.fetching,
    changed,
    serveFailed: mutation.isError && !changed,
  };
}

type ServeQueue = ReturnType<typeof useQueue> & {
  flow: OrderFlow;
  serve: (order: Order) => void;
  busy: boolean;
  changed: boolean;
  serveFailed: boolean;
};
