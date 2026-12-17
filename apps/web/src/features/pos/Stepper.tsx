import { ORDER_ITEM_QUANTITY_MAX, type OrderItem } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import type { Controls } from './Sales';

export function Stepper({ item, controls }: { item: OrderItem; controls: Controls }): ReactNode {
  const { busy, order, submit } = controls;
  const update = (quantity: number) => {
    submit({ edit: item.id, values: { version: order.version, quantity } });
  };
  return (
    <>
      <Button
        aria-label={t('minus')}
        disabled={busy || item.quantity <= 1}
        onClick={() => {
          update(item.quantity - 1);
        }}
      >
        −
      </Button>
      <Button
        aria-label={t('plus')}
        disabled={busy || item.quantity >= ORDER_ITEM_QUANTITY_MAX}
        onClick={() => {
          update(item.quantity + 1);
        }}
      >
        +
      </Button>
    </>
  );
}
