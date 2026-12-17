import { ORDER_ITEM_QUANTITY_MAX, type OrderItem } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { QuantityStepper } from './QuantityStepper';
import type { Controls } from './Sales';

export function Stepper({ item, controls }: { item: OrderItem; controls: Controls }): ReactNode {
  return (
    <QuantityStepper
      busy={controls.busy}
      value={item.quantity}
      min={1}
      max={ORDER_ITEM_QUANTITY_MAX}
      update={(quantity) => {
        controls.submit({ edit: item.id, values: { version: controls.order.version, quantity } });
      }}
    />
  );
}
