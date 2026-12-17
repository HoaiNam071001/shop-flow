import type { OrderItem } from '@shopflow/contracts';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { Line } from './Line';
import type { Controls } from './Sales';
function batches(items: OrderItem[]) {
  const result = new Map<number | null, OrderItem[]>();
  for (const item of items) {
    result.set(item.batch, [...(result.get(item.batch) ?? []), item]);
  }
  return Array.from(result);
}
export function Batches({
  items,
  controls,
  service,
}: {
  items: OrderItem[];
  controls?: Controls;
  service?: { busy: boolean; serve: (items: OrderItem[]) => void };
}): ReactNode {
  return (
    <div className="pos-lines">
      {!items.length && t('noData')}
      {batches(items).map(([batch, items]) => (
        <section key={batch ?? 'pending'}>
          <h3>
            {batch === null ? t('pending') : t('batch')} {batch}
          </h3>
          {items.map((item) => (
            <Line key={item.id} item={item} controls={controls} service={service} />
          ))}
        </section>
      ))}
    </div>
  );
}
