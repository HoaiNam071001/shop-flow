import { formatMoney, multiplyMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { Badge } from '@/components/Badge/Badge';
import { defaultStepperMax, Stepper, type StepperProps } from '@/components/Stepper/Stepper';
import { categoryColors, type CategoryColor } from '@/lib/category';

export type OrderLineProps = Pick<StepperProps, 'incrementLabel' | 'decrementLabel'> & {
  name: string;
  price: number;
  qty: number;
  options?: string;
  category?: CategoryColor;
  onQtyChange?: (qty: number) => void;
} & ({ sent?: false; sentLabel?: string } | { sent: boolean; sentLabel: string });

/** Thrown when a line quantity is not a non-negative safe integer. */
export class InvalidQuantityError extends Error {
  readonly code = 'INVALID_QUANTITY';

  constructor(qty: number) {
    super(`Quantity must be a non-negative safe integer, got ${String(qty)}`);
    this.name = 'InvalidQuantityError';
  }
}

function lineTotal(price: number, qty: number): string {
  if (!Number.isSafeInteger(qty) || qty < 0) {
    throw new InvalidQuantityError(qty);
  }
  return formatMoney(multiplyMoney(price, qty));
}

export function OrderLine(props: OrderLineProps): ReactNode {
  const { name, price, qty, options, category, sent, sentLabel, onQtyChange } = props;
  const { fill } = categoryColors(category);
  return (
    <div className="sf-line">
      <div className="sf-line-main">
        <span className="sf-line-name">
          <span className="sf-line-dot" style={{ backgroundColor: fill }} aria-hidden="true" />
          {name}
        </span>
        {options ? <span className="sf-hint">{options}</span> : null}
        {sent ? <Badge tone="warning">{sentLabel}</Badge> : null}
      </div>
      <div className="sf-line-side">
        <span className="sf-num sf-price">{lineTotal(price, qty)}</span>
        <Stepper
          size="lg"
          label={name}
          value={qty}
          min={0}
          max={Math.max(defaultStepperMax, qty)}
          decDisabled={sent}
          decrementLabel={props.decrementLabel}
          incrementLabel={props.incrementLabel}
          onChange={onQtyChange}
        />
      </div>
    </div>
  );
}
