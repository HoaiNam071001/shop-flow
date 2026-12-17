import type { ReactNode } from 'react';

import { Icon } from '@/components/Icon/Icon';
import { cx } from '@/lib/cx';
import { useValue, type ValueProps } from '@/lib/useValue';
const minimum = 0;
export const defaultStepperMax = 999;
const iconSize = 14;
export type StepperProps = ValueProps<number> & {
  min?: number;
  max?: number;
  decDisabled?: boolean;
  size?: 'md' | 'lg';
  decrementLabel: string;
  incrementLabel: string;
};
export function Stepper(props: StepperProps): ReactNode {
  const {
    label,
    min = minimum,
    max = defaultStepperMax,
    disabled,
    decDisabled,
    size,
    decrementLabel,
    incrementLabel,
  } = props;
  const [raw, change] = useValue(props, min);
  const value = Math.max(min, Math.min(max, raw));
  return (
    <div
      role="group"
      aria-label={label}
      className={cx('sf-stepper', size === 'lg' && 'sf-stepper-lg')}
    >
      <button
        type="button"
        aria-label={decrementLabel}
        disabled={disabled === true || decDisabled === true || value <= min}
        onClick={() => {
          change(value - 1);
        }}
      >
        <Icon name="minus" size={iconSize} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        aria-label={incrementLabel}
        disabled={disabled === true || value >= max}
        onClick={() => {
          change(value + 1);
        }}
      >
        <Icon name="plus" size={iconSize} />
      </button>
    </div>
  );
}
