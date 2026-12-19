import { PRODUCT_NAME_MAX_LENGTH } from '@shopflow/contracts';
import { Switch } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { ModifierField } from './ModifierField';
import { MULTI, OPTIONAL, REQUIRED, SINGLE, type ModifierGroupForm } from './modifier-group-form';
import styles from './modifier-groups.module.css';

type Props = { form: UseFormReturn<ModifierGroupForm>; disabled: boolean };

function selectionBounds({ form, disabled }: Props): ReactNode {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <div className={styles.pair}>
      <ModifierField
        {...register('minSelect', { setValueAs: toNumber })}
        label={t('modifierGroups.min')}
        error={errors.minSelect?.message}
        type="number"
        min={0}
        step={1}
        required
        readOnly={disabled}
      />
      <ModifierField
        {...register('maxSelect', { setValueAs: toNumber })}
        label={t('modifierGroups.max')}
        error={errors.maxSelect?.message}
        type="number"
        min={1}
        step={1}
        required
        readOnly={disabled}
      />
    </div>
  );
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return value;
  }
  return typeof value === 'string' && value.trim() !== '' ? Number(value) : undefined;
}

function activeSwitch({ form, disabled }: Props): ReactNode {
  return (
    <Controller
      control={form.control}
      name="isActive"
      render={({ field }) => (
        <Switch
          label={t('modifierGroups.active')}
          checked={field.value}
          onChange={field.onChange}
          disabled={disabled}
        />
      )}
    />
  );
}

export function ModifierGroupFields({ form, disabled }: Props): ReactNode {
  const {
    control,
    register,
    formState: { errors },
  } = form;
  const mode = useWatch({ control, name: 'mode' });
  return (
    <>
      <div className={styles.pair}>
        <ModifierField
          {...register('name')}
          label={t('modifierGroups.name')}
          error={errors.name?.message}
          required
          maxLength={PRODUCT_NAME_MAX_LENGTH}
          readOnly={disabled}
        />
        {activeSwitch({ form, disabled })}
      </div>
      <div className={styles.pair}>
        <FormDropdown
          control={control}
          name="mode"
          label={t('modifierGroups.mode')}
          options={[
            { value: SINGLE, label: t('modifierGroups.single') },
            { value: MULTI, label: t('modifierGroups.multi') },
          ]}
          disabled={disabled}
        />
        {mode === SINGLE ? (
          <FormDropdown
            control={control}
            name="required"
            label={t('modifierGroups.required')}
            options={[
              { value: REQUIRED, label: t('modifierGroups.yes') },
              { value: OPTIONAL, label: t('modifierGroups.no') },
            ]}
            disabled={disabled}
          />
        ) : null}
      </div>
      {mode === MULTI ? selectionBounds({ form, disabled }) : null}
    </>
  );
}
