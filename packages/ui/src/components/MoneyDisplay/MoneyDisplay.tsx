import { formatMoney } from '@shopflow/utils';
import { type ReactNode, useId } from 'react';

import { cx } from '@/lib/cx';

export type MoneyDisplayProps = {
  value: number;
  /** Use `sm` for inline amounts in tables and other compact layouts. */
  size?: 'sm' | 'lg';
  label?: string;
  /** Enable when the display stays mounted while the amount changes. */
  live?: boolean;
};

function regionRole(live: boolean, named: boolean): 'status' | 'group' | undefined {
  if (live) {
    return 'status';
  }
  return named ? 'group' : undefined;
}

/**
 * The label and amount are named together as a group. When live, the whole block is the status
 * region so the announcement is its text (label and amount), not an aria-label.
 */
export function MoneyDisplay({ value, label, live, size = 'lg' }: MoneyDisplayProps): ReactNode {
  const labelId = useId();
  const named = label !== undefined && label !== '';
  return (
    <div
      className="sf-field"
      role={regionRole(live === true, named)}
      aria-labelledby={live !== true && named ? labelId : undefined}
    >
      {named ? (
        <span className="sf-label" id={labelId}>
          {label}
        </span>
      ) : null}
      <span className={cx('sf-money-display sf-num', size === 'sm' && 'sf-money-display-sm')}>
        {formatMoney(value)}
      </span>
    </div>
  );
}
