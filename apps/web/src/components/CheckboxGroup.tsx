import { Checkbox, type DropdownOption } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

type Props = {
  label: string;
  hideLabel?: boolean;
  render?: (choice: (option: DropdownOption) => ReactNode) => ReactNode;
  options: readonly DropdownOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  onBlur?: () => void;
  disabled?: boolean;
  error?: string;
  hint?: string;
};

function renderChoice(
  option: DropdownOption,
  {
    render,
    value,
    disabled,
    onChange,
    onBlur,
  }: Pick<Props, 'render' | 'value' | 'disabled' | 'onChange' | 'onBlur'>,
): ReactNode {
  const caption = render ? { 'aria-label': option.label } : { label: option.label };
  return (
    <Checkbox
      {...caption}
      key={option.value}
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
  );
}

export function CheckboxGroup({
  label,
  hideLabel,
  render,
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
  const choice = (option: DropdownOption): ReactNode =>
    renderChoice(option, { render, value, disabled, onChange, onBlur });
  return (
    <div
      className="sf-field"
      role="group"
      aria-labelledby={id}
      aria-describedby={message ? `${id}-message` : undefined}
      aria-invalid={error ? true : undefined}
    >
      <span id={id} className={hideLabel ? 'sf-visually-hidden' : 'sf-label'}>
        {label}
      </span>
      {render ? render(choice) : options.map(choice)}
      {message ? (
        <span id={`${id}-message`} className={error ? 'sf-error' : 'sf-hint'}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
