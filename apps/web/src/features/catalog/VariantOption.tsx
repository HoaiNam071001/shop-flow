import type { OptionGroup } from '@shopflow/contracts';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import type { Values } from './variant-form';
type Props = { form: UseFormReturn<Values>; group: OptionGroup; editing: boolean };
export function VariantOption({ form, group, editing }: Props): ReactNode {
  const {
    control,
    formState: { errors },
  } = form;
  return (
    <FormDropdown
      control={control}
      name={`optionValues.${group.id}`}
      label={group.name}
      disabled={editing}
      error={errors.optionValues?.[group.id] ? t('catalog.invalid') : undefined}
      options={[
        { value: '', label: t('catalog.choose') },
        ...group.values
          .filter((v) => editing || !v.deprecated)
          .map((value) => ({ value: value.id, label: value.label })),
      ]}
    />
  );
}
