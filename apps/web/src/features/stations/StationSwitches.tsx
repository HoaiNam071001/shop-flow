import { Switch } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import type { StationForm } from './station-form';
import styles from './stations.module.css';

const SWITCHES = [
  { name: 'autoPrint', label: 'stations.autoPrint' },
  { name: 'showOnScreen', label: 'stations.showOnScreen' },
] as const;

export function StationSwitches({
  form,
  disabled,
}: {
  form: UseFormReturn<StationForm>;
  disabled: boolean;
}): ReactNode {
  return (
    <div className={styles.checks}>
      {SWITCHES.map(({ name, label }) => (
        <Controller
          key={name}
          control={form.control}
          name={name}
          render={({ field }) => (
            <Switch
              label={t(label)}
              checked={field.value}
              disabled={disabled}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      ))}
    </div>
  );
}
