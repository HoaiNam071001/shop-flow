import { Switch } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { t } from '@/i18n';

import { BEHAVIORS } from './behavior-definitions';
import styles from './product-types.module.css';
import type { TypeForm } from './type-form';

export function BehaviorSwitches({ locked }: { locked: boolean }): ReactNode {
  const id = useId();
  const { control } = useFormContext<TypeForm>();
  return (
    <fieldset className={styles.fieldset} disabled={locked}>
      <legend>{t('productTypes.behaviors')}</legend>
      {BEHAVIORS.map(({ key, label, hint }) => (
        <Controller
          key={key}
          control={control}
          name={`behaviors.${key}`}
          render={({ field }) => (
            <div>
              <Switch
                label={t(label)}
                checked={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-describedby={`${id}-${key}`}
              />
              <span className={styles.hint} id={`${id}-${key}`}>
                {t(hint)}
              </span>
            </div>
          )}
        />
      ))}
    </fieldset>
  );
}
