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
  serve: (items: Order['items']) => void;
}): ReactNode {
  const ready = order.items.filter((item) => item.status === 'ready');
  return (
    <section className="pos-cart" data-cooking={!ready.length}>
      <div className="pos-between">
        <strong>{location}</strong>
        {t(order.status)}
      </div>
      <span>{order.code}</span>
      <Batches
        service={{ busy, serve }}
        items={order.items.filter((item) => item.status !== 'voided')}
      />
      {ready.length > 0 && (
        <Button
          variant="primary"
          disabled={busy}
          onClick={() => {
            serve(ready);
          }}
        >
          {t('serveAll')}
        </Button>
      )}
    </section>
  );
}
