import { splitOrderSchema } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { t } from '@/i18n';

import type { DialogProps } from './BillActions';
import { QuantityStepper } from './QuantityStepper';

export function SplitDialog({
  controls: { order, busy, submit },
  close,
  total,
}: DialogProps & { total: number }): ReactNode {
  const [counts, set] = useState<Record<string, number>>({});
  const items = order.items
    .map(({ id }) => ({ itemId: id, quantity: counts[id] ?? 0 }))
    .filter((x) => x.quantity > 0);
  const moved = items.reduce((sum, x) => sum + x.quantity, 0);
  const valid =
    splitOrderSchema.safeParse({ version: order.version, items }).success && moved < total;
  return (
    <>
      {order.items.map((line) => {
        const value = counts[line.id] ?? 0;
        const update = (quantity: number) => {
          set({ ...counts, [line.id]: quantity });
        };
        return (
          <article key={line.id} className="pos-between">
            <span>
              {line.name} {line.modifiers.map((x) => x.name).join(' · ')} {line.note}
            </span>
            <div className="pos-row">
              <QuantityStepper
                busy={busy}
                value={value}
                min={0}
                max={line.quantity}
                update={update}
              />
            </div>
          </article>
        );
      })}
      <Button
        variant="primary"
        disabled={busy || !valid}
        onClick={() => {
          submit({ items }, close);
        }}
      >
        {t('confirmSplit')}
      </Button>
    </>
  );
}
