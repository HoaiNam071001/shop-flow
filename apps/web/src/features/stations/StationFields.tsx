import { STATION_NAME_MAX, type KitchenSetup } from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

import { ROUTES } from '@/app/routes';
import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { ColorPicker } from './ColorPicker';
import type { StationForm } from './station-form';
import styles from './stations.module.css';

type Props = { form: UseFormReturn<StationForm>; setup: KitchenSetup; disabled: boolean };

/** Name, ticket printer and colour of a station. */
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
      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <ColorPicker value={field.value} onChange={field.onChange} disabled={disabled} />
        )}
      />
    </>
  );
}
