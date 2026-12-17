import type { Order } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { Batches } from './Batches';

export function ServeCard({
  order,
  location,
  busy,
  serve,
}: {
  order: Order;
  location: string;
  busy: boolean;
  serve: () => void;
}): ReactNode {
  const ready = order.status === 'ready';
  return (
    <section className="pos-cart" data-cooking={!ready}>
      <div className="pos-between">
        <strong>{location}</strong>
        {t(order.status)}
      </div>
      <span>{order.code}</span>
      <Batches items={order.items.filter((item) => item.status !== 'voided')} />
      {ready && (
        <Button variant="primary" disabled={busy} onClick={serve}>
          {t('served')}
        </Button>
      )}
    </section>
  );
}
