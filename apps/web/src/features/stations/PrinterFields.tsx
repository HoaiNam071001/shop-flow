import {
  PRINTER_CONNECTIONS,
  PRINTER_COPIES_MAX,
  PRINTER_NAME_MAX,
  PRINTER_PAPER_WIDTHS,
  PRINTER_PORT_MAX,
} from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t, tf } from '@/i18n';

import type { PrinterFormOutput, PrinterFormValues } from './printer-form';
import styles from './stations.module.css';

type Props = {
  form: UseFormReturn<PrinterFormValues, unknown, PrinterFormOutput>;
  disabled: boolean;
};

function LanFields({ form, disabled }: Props): ReactNode {
  const { register, formState } = form;
  return (
    <>
      <TextField
        {...register('host')}
        label={t('printers.host')}
        inputMode="decimal"
        placeholder="192.168.1.50"
        error={formState.errors.host?.message}
        required
        readOnly={disabled}
      />
      <TextField
        {...register('port', { valueAsNumber: true })}
        label={t('printers.port')}
        type="number"
        min={1}
        max={PRINTER_PORT_MAX}
        error={formState.errors.port?.message}
        required
        readOnly={disabled}
      />
    </>
  );
}

export function PrinterFields({ form, disabled }: Props): ReactNode {
  const { control, register, formState } = form;
  const connection = useWatch({ control, name: 'connection' });
  return (
    <div className={styles.pair}>
      <TextField
        {...register('name')}
        label={t('printers.name')}
        error={formState.errors.name?.message}
        maxLength={PRINTER_NAME_MAX}
        required
        readOnly={disabled}
      />
      <FormDropdown
        control={control}
        name="connection"
        label={t('printers.connection')}
        options={PRINTER_CONNECTIONS.map((value) => ({
          value,
          label: t(`printers.connection.${value}`),
        }))}
        disabled={disabled}
      />
      {connection === 'lan' ? <LanFields form={form} disabled={disabled} /> : null}
      <FormDropdown
        control={control}
        name="paperWidth"
        label={t('printers.paper')}
        options={PRINTER_PAPER_WIDTHS.map((width) => ({
          value: String(width),
          label: tf('printers.paperValue', { width }),
        }))}
        disabled={disabled}
      />
      <TextField
        {...register('copies', { valueAsNumber: true })}
        label={t('printers.copies')}
        type="number"
        min={1}
        max={PRINTER_COPIES_MAX}
        error={formState.errors.copies?.message}
        readOnly={disabled}
      />
    </div>
  );
}
