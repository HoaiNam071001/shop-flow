import type { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { t, type MessageKey } from '@/i18n';
type Props = {
  name: string;
  label: MessageKey;
  type?: 'text' | 'number' | 'checkbox' | 'datetime-local';
  children?: ReactNode;
};
export function Field({ name, label, type = 'text', children }: Props): ReactNode {
  const { register, getFieldState, formState } = useFormContext();
  const { invalid } = getFieldState(name, formState);
  return (
    <label>
      {t(label)}
      {children ? (
        <select
          {...register(name, { setValueAs: (value: unknown) => (value === '' ? null : value) })}
        >
          {children}
        </select>
      ) : (
        <input type={type} {...register(name, { valueAsNumber: type === 'number' })} />
      )}
      {invalid ? <span role="alert">{t('catalog.invalid')}</span> : null}
    </label>
  );
}
