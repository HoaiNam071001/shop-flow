import { orderPageSchema, type Order } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useQueries } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { conflict, useMove } from '@/lib/kitchen';
import { useBranchEvents, FALLBACK_MS } from '@/lib/realtime';

import { ServeCard } from './ServeCard';
import { useTables } from './bills-data';
import { orders, pages, type Access } from './data';

function priority(order: Order) {
  return Number(order.items.some((i) => i.status === 'ready'));
}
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
      refetchInterval: FALLBACK_MS,
      staleTime: 0,
    })),
  });
  const queries = [tables, ...lists];
  const refresh = async () => {
    await Promise.all(queries.map((q) => q.refetch()));
  };
  useBranchEvents(branchId, token, () => {
    void refresh();
  });
  const mutation = useMove(token, refresh);
  return {
    tables: tables.data ?? [],
    queue: lists.flatMap((q) => q.data ?? []).sort((a, b) => priority(b) - priority(a)),
    mutation,
    refresh,
    busy: mutation.isPending || queries.some((q) => q.isFetching),
    loading: queries.some((q) => q.isPending),
    failed: queries.some((q) => q.isError),
  };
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
              serve={(items) => {
                mutation.mutate({ items, to: 'served' });
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
