import { orderTransitions } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ServeCard } from '@/features/pos/ServeCard';
import { type Access } from '@/features/pos/data';
import { useServeQueue } from '@/features/pos/use-serve-queue';
import { t } from '@/i18n';

type Props = { access: Access; branchId: string };

export function Serve({ access, branchId }: Props): ReactNode {
  const queue = useServeQueue(access, branchId);
  const changed = queue.changed ? <strong role="status">{t('changed')}</strong> : null;
  if (!queue.enabled) {
    return (
      <>
        {changed}
        <p>{t('serveDisabled')}</p>
      </>
    );
  }
  const transitions = orderTransitions(queue.flow);
  const codes = new Map(queue.tables.map((table) => [table.id, table.code]));
  return (
    <>
      <Button
        disabled={queue.busy}
        onClick={() => {
          void queue.refresh();
        }}
      >
        {t('refreshOrders')}
      </Button>
      {changed}
      {(queue.failed || queue.serveFailed) && <p role="alert">{t('auth.error.generic')}</p>}
      {queue.loading && t('loading')}
      {!queue.loading && !queue.failed && (
        <div className="pos-grid pos-queue">
          {queue.orders.length === 0 && t('noWaiting')}
          {queue.orders.map((order) => (
            <ServeCard
              key={order.id}
              order={order}
              location={order.tableId ? (codes.get(order.tableId) ?? t('unknownTable')) : t('away')}
              busy={queue.busy}
              canServe={transitions[order.status].includes('served')}
              serve={() => {
                queue.serve(order);
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
