import type { OptionGroup } from '@shopflow/contracts';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import type { Values } from './variant-form';
type Props = { form: UseFormReturn<Values>; group: OptionGroup; editing: boolean };
export function VariantOption({ form, group, editing }: Props): ReactNode {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <label key={group.id}>
      {group.name}
      <select disabled={editing} {...register(`optionValues.${group.id}`)}>
        <option value="">{t('catalog.choose')}</option>
        {group.values
          .filter((v) => editing || !v.deprecated)
          .map((value) => (
            <option key={value.id} value={value.id}>
              {value.label}
            </option>
          ))}
      </select>
      {errors.optionValues?.[group.id] ? t('catalog.invalid') : null}
    </label>
  );
}
