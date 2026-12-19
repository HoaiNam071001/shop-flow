import type { DropdownOption } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t, type MessageKey } from '@/i18n';
type Props = {
  name: string;
  label: MessageKey;
  type?: 'text' | 'number' | 'checkbox' | 'datetime-local';
  /** Renders a dropdown instead of an input; `''` is stored as null. */
  options?: readonly DropdownOption[];
};
export function Field({ name, label, type = 'text', options }: Props): ReactNode {
  const { register, control, getFieldState, formState } = useFormContext();
  const { invalid } = getFieldState(name, formState);
  if (options) {
    return (
      <FormDropdown
        control={control}
        name={name}
        label={t(label)}
        nullable
        options={options}
        error={invalid ? t('catalog.invalid') : undefined}
      />
    );
  }
  return (
    <label>
      {t(label)}
      <input type={type} {...register(name, { valueAsNumber: type === 'number' })} />
      {invalid ? <span role="alert">{t('catalog.invalid')}</span> : null}
    </label>
  );
}
