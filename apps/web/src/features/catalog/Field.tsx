import type { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { t, type MessageKey } from '@/i18n';
type Props = {
  name: string;
  label: MessageKey;
  type?: 'text' | 'checkbox';
};
export function Field({ name, label, type = 'text' }: Props): ReactNode {
  const { register, getFieldState, formState } = useFormContext();
  const { invalid } = getFieldState(name, formState);
  return (
    <label>
      {t(label)}
      <input type={type} {...register(name)} />
      {invalid ? <span role="alert">{t('catalog.invalid')}</span> : null}
    </label>
  );
}
