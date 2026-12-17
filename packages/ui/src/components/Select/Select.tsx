import type { ReactNode, SelectHTMLAttributes } from 'react';

import { Field, type FieldProps } from '@/components/Field';
import { Icon } from '@/components/Icon/Icon';
import { cx } from '@/lib/cx';
export type SelectProps = FieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'children' | 'multiple'> & {
    options: readonly { label: string; value: string; disabled?: boolean }[];
    size?: 'md' | 'lg';
  };
export function Select({
  id,
  label,
  style,
  hint,
  error,
  className,
  options,
  size,
  ...rest
}: SelectProps): ReactNode {
  return (
    <Field {...{ id, label, style, hint, error }}>
      {(attributes) => (
        <div
          className={cx(
            'sf-control sf-select',
            size === 'lg' && 'sf-control-lg',
            error && 'is-invalid',
          )}
        >
          <select {...rest} {...attributes} className={cx('sf-input', className)}>
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon name="chevron-down" className="sf-chev" />
        </div>
      )}
    </Field>
  );
}
