import { Checkbox, type DropdownOption } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

type Props = {
  label: string;
  options: readonly DropdownOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  onBlur?: () => void;
  disabled?: boolean;
  error?: string;
  hint?: string;
};

export function CheckboxGroup({
  label,
  options,
  value,
  onChange,
  onBlur,
  disabled,
  error,
  hint,
}: Props): ReactNode {
  const id = useId();
  const message = error ?? hint;
  return (
    <div
      className="sf-field"
      role="group"
      aria-labelledby={id}
      aria-describedby={message ? `${id}-message` : undefined}
      aria-invalid={error ? true : undefined}
    >
      <span id={id} className="sf-label">
        {label}
      </span>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          label={option.label}
          checked={value.includes(option.value)}
          disabled={disabled === true || option.disabled === true}
          onBlur={onBlur}
          onChange={({ currentTarget }) => {
            onChange(
              currentTarget.checked
                ? [...value, option.value]
                : value.filter((selected) => selected !== option.value),
            );
          }}
        />
      ))}
      {message ? (
        <span id={`${id}-message`} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
