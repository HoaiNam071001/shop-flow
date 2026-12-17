import type { ReactNode } from 'react';

import { cx } from '@/lib/cx';
import { moveFocus } from '@/lib/moveFocus';
import { useValue, type ValueProps } from '@/lib/useValue';
type Option = { value: string; label: string; disabled?: boolean };
export type SegmentedControlProps = ValueProps<string> & {
  options: readonly Option[];
  size?: 'md' | 'lg';
  block?: boolean;
};
export function SegmentedControl(props: SegmentedControlProps): ReactNode {
  const { options, label, size, block, disabled } = props;
  const first = options.find((option) => !option.disabled)?.value ?? '';
  const [value, change] = useValue(props, first);
  const active = options.some((option) => option.value === value && !option.disabled)
    ? value
    : first;
  function segment(option: Option): ReactNode {
    const checked = active === option.value;
    return (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={checked}
        tabIndex={checked ? 0 : -1}
        className="sf-seg-item"
        disabled={disabled === true || option.disabled}
        onClick={() => {
          change(option.value);
        }}
      >
        {option.label}
      </button>
    );
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx('sf-seg', size === 'lg' && 'sf-seg-lg', block && 'sf-seg-block')}
      onKeyDown={moveFocus}
    >
      {options.map(segment)}
    </div>
  );
}
