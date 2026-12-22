import { STATION_COLORS, STATION_NAME_MAX, type KitchenSetup } from '@shopflow/contracts';
import { RadioGroup, Switch, TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

import { ROUTES } from '@/app/routes';
import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import type { StationForm } from './station-form';
import styles from './stations.module.css';

type Props = { form: UseFormReturn<StationForm>; setup: KitchenSetup; disabled: boolean };

const SWITCHES = [
  { name: 'autoPrint', label: 'stations.autoPrint' },
  { name: 'showOnScreen', label: 'stations.showOnScreen' },
] as const;

function ColorField({ form, disabled }: Omit<Props, 'setup'>): ReactNode {
  return (
    <Controller
      control={form.control}
      name="color"
      render={({ field }) => (
        <RadioGroup
          label={t('stations.color')}
          options={STATION_COLORS.map((color) => ({
            value: color,
            label: t(`stations.color.${color}`),
          }))}
          value={field.value}
          disabled={disabled}
          onChange={field.onChange}
        />
      )}
    />
  );
}

function StationSwitches({ form, disabled }: Omit<Props, 'setup'>): ReactNode {
  return (
    <div className={styles.pair}>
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

/** Name, ticket printer, colour and the two switches of a station. */
export function StationFields({ form, setup, disabled }: Props): ReactNode {
  const { control, register, formState } = form;
  return (
    <>
      <div className={styles.pair}>
        <TextField
          {...register('name')}
          label={t('stations.name')}
          error={formState.errors.name?.message}
          maxLength={STATION_NAME_MAX}
          required
          readOnly={disabled}
        />
        <FormDropdown
          control={control}
          name="printerId"
          label={t('stations.ticketPrinter')}
          hint={t('stations.ticketHint')}
          options={[
            { value: '', label: t('stations.noTicket') },
            ...setup.printers.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          manage={{ href: ROUTES.stationPrinters, label: t('stations.managePrinters') }}
          disabled={disabled}
        />
      </div>
      <ColorField form={form} disabled={disabled} />
      <StationSwitches form={form} disabled={disabled} />
    </>
  );
}
