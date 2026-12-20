import type { Order } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { Batches } from '@/features/pos/Batches';
import { t } from '@/i18n';

export function ServeCard({
  order,
  location,
  busy,
  canServe,
  serve,
}: {
  order: Order;
  location: string;
  busy: boolean;
  canServe: boolean;
  serve: () => void;
}): ReactNode {
  return (
    <section className="pos-cart" data-cooking={!canServe}>
      <div className="pos-between">
        <strong>{location}</strong>
        {t(order.status)}
      </div>
      <span>{order.code}</span>
      <Batches items={order.items.filter((item) => item.status !== 'voided')} />
      {canServe && (
        <Button variant="primary" disabled={busy} onClick={serve}>
          {t('served')}
        </Button>
      )}
    </section>
  );
}
