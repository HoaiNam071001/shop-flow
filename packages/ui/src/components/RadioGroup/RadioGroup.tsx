import { useId, type ReactNode } from 'react';

import type { SegmentedControlProps } from '@/components/SegmentedControl/SegmentedControl';
import { moveFocus } from '@/lib/moveFocus';
import { useValue, type ValueProps } from '@/lib/useValue';

export type RadioGroupProps = ValueProps<string> & {
  options: SegmentedControlProps['options'];
  name?: string;
};

export function RadioGroup(props: RadioGroupProps): ReactNode {
  const { options, label, disabled, name } = props;
  const id = useId();
  const [value, change] = useValue(props, undefined);
  const enabled = options.filter((item) => item.disabled !== true);
  const active = enabled.find((item) => item.value === value) ?? enabled[0];

  function radio(option: RadioGroupProps['options'][number]): ReactNode {
    return (
      <label key={option.value} className="sf-check sf-radio">
        <input
          type="radio"
          name={name ?? id}
          value={option.value}
          checked={value === option.value}
          disabled={option.disabled}
          tabIndex={active === option ? 0 : -1}
          onChange={() => {
            change(option.value);
          }}
        />
        <span className="sf-box" aria-hidden="true" />
        <span>{option.label}</span>
      </label>
    );
  }

  return (
    <fieldset
      className="sf-radiogroup"
      role="radiogroup"
      aria-labelledby={id}
      disabled={disabled}
      onKeyDown={moveFocus}
    >
      <legend id={id} className="sf-label">
        {label}
      </legend>
      {options.map(radio)}
    </fieldset>
  );
}
