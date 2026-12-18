import { ERROR_CODES, orderSchema, orderPageSchema, type Order } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useQueries, useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { ApiRequestError, postJson } from '@/lib/api-client';
import { pages } from '@/lib/pages';

import { ServeCard } from './ServeCard';
import { useTables } from './bills-data';
import { orders, orderPath, type Access } from './data';

const REFRESH_MS = 15_000;
const statuses = ['ready', 'in_progress', 'confirmed'] as const;
type Props = { access: Access; branchId: string };

function useQueue({ access, branchId }: Props) {
  const { token, userId } = access;
  const tables = useTables(access, branchId);
  const lists = useQueries({
    queries: statuses.map((status) => ({
      queryKey: [orders, userId, { branchId, status }],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        pages(orders, orderPageSchema, { token, signal }, { branchId, status }),
      refetchInterval: REFRESH_MS,
      staleTime: 0,
    })),
  });
  const queries = [tables, ...lists];
  const refresh = async () => {
    await Promise.all(queries.map((q) => q.refetch()));
  };
  const mutation = useMutation({
    mutationFn: ({ id, version }: Order) =>
      postJson(orderPath(id) + '/status', orderSchema, {
        token,
        body: { version, status: 'served' },
      }),
    onSuccess: refresh,
    onError: async (error) => {
      if (conflict(error)) {
        await refresh();
      }
    },
  });
  return {
    tables: tables.data ?? [],
    queue: lists.flatMap((q) => q.data ?? []),
    mutation,
    refresh,
    busy: mutation.isPending || queries.some((q) => q.isFetching),
    loading: queries.some((q) => q.isPending),
    failed: queries.some((q) => q.isError),
  };
}
function conflict(error: unknown) {
  return error instanceof ApiRequestError && error.code === ERROR_CODES.ORDER_VERSION_CONFLICT;
}
export function Serve(props: Props): ReactNode {
  const { tables, queue, mutation, refresh, busy, loading, failed } = useQueue(props);
  const codes = new Map(tables.map((table) => [table.id, table.code]));
  return (
    <>
      <Button
        disabled={busy}
        onClick={() => {
          void refresh();
        }}
      >
        {t('refreshOrders')}
      </Button>
      {conflict(mutation.error) && <strong role="status">{t('changed')}</strong>}
      {(failed || (mutation.isError && !conflict(mutation.error))) && (
        <p role="alert">{t('auth.error.generic')}</p>
      )}
      {loading && t('loading')}
      {!loading && !failed && (
        <div className="pos-grid pos-queue">
          {!queue.length && t('noWaiting')}
          {queue.map((order) => (
            <ServeCard
              key={order.id}
              order={order}
              location={order.tableId ? (codes.get(order.tableId) ?? t('unknownTable')) : t('away')}
              busy={busy}
              serve={() => {
                mutation.mutate(order);
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
