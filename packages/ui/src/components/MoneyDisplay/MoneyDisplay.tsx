import { formatMoney } from '@shopflow/utils';
import { type ReactNode, useId } from 'react';

export type MoneyDisplayProps = {
  value: number;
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
export function MoneyDisplay({ value, label, live }: MoneyDisplayProps): ReactNode {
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
      <span className="sf-money-display sf-num">{formatMoney(value)}</span>
    </div>
  );
}
