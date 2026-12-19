import { Checkbox } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { t } from '@/i18n';

import styles from './product-types.module.css';
import type { TypeForm } from './type-form';

type Props = { path: `attributes.${number}`; locked: boolean; filterable: boolean };

export function AttributeFlags({ path, locked, filterable }: Props): ReactNode {
  const { control } = useFormContext<TypeForm>();
  return (
    <div className={styles.line}>
      <Controller
        control={control}
        name={`${path}.required`}
        render={({ field }) => (
          <Checkbox
            label={t('productTypes.required')}
            checked={field.value}
            onBlur={field.onBlur}
            onChange={field.onChange}
            disabled={locked}
          />
        )}
      />
      <Controller
        control={control}
        name={`${path}.filterable`}
        render={({ field }) => (
          <Checkbox
            label={t('productTypes.filterable')}
            checked={filterable && field.value}
            onBlur={field.onBlur}
            onChange={field.onChange}
            disabled={locked || !filterable}
            title={filterable ? undefined : t('productTypes.filterDisabled')}
          />
        )}
      />
    </div>
  );
}
