import { Dropdown, type DropdownProps } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';

type Props<T extends FieldValues, O extends FieldValues> = {
  control: Control<T, unknown, O>;
  name: Path<T>;
  label: string;
  options: DropdownProps['options'];
  manage?: DropdownProps['manage'];
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  /** The empty option (value `''`) is stored as `null` instead of an empty string. */
  nullable?: boolean;
  onValueChange?: (value: string) => void;
};

/**
 * The only way to put a select in a react-hook-form form: binds `Dropdown` to a field.
 * A native `<select>` is banned by ESLint (see AGENTS.md "Select controls").
 */
export function FormDropdown<T extends FieldValues, O extends FieldValues = T>({
  control,
  name,
  nullable,
  onValueChange,
  ...rest
}: Props<T, O>): ReactNode {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Dropdown
          {...rest}
          onBlur={field.onBlur}
          value={typeof field.value === 'string' ? field.value : ''}
          onChange={(value) => {
            field.onChange(nullable && value === '' ? null : value);
            onValueChange?.(value);
          }}
        />
      )}
    />
  );
}
