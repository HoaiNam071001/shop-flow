import { TRANSFER_PREFIX_MAX, type PaymentSetup } from '@shopflow/contracts';
import { Switch, TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';

import { ROUTES } from '@/app/routes';
import { FormDropdown } from '@/components/FormDropdown';
import { t, tf } from '@/i18n';

import type { MethodForm } from './method-form';
import { accountLabel } from './payment-text';
import styles from './payments.module.css';

type Props = { form: UseFormReturn<MethodForm>; setup: PaymentSetup; disabled: boolean };

const SWITCHES = [
  { name: 'allowManualConfirm', label: 'payments.method.manual' },
  { name: 'requireReference', label: 'payments.method.ref' },
] as const;

/** Account and transfer note of transfer and VietQR. */
export function BankFields({
  form,
  setup,
  disabled,
  noAccount,
}: Props & { noAccount: boolean }): ReactNode {
  const { control, register, formState } = form;
  const prefix = useWatch({ control, name: 'transferPrefix' });
  return (
    <>
      <FormDropdown
        control={control}
        name="bankAccountId"
        label={t('payments.method.account')}
        options={setup.accounts.map((account) => ({
          value: account.id,
          label: accountLabel(account),
        }))}
        manage={{ href: ROUTES.paymentAccounts, label: t('payments.method.manageAccounts') }}
        error={noAccount ? t('payments.method.noAccount') : undefined}
        disabled={disabled}
      />
      <TextField
        {...register('transferPrefix')}
        label={t('payments.method.prefix')}
        hint={tf('payments.method.prefixHint', {
          example: `${prefix}${t('payments.method.sampleOrder')}`,
          max: TRANSFER_PREFIX_MAX,
        })}
        maxLength={TRANSFER_PREFIX_MAX}
        error={formState.errors.transferPrefix?.message}
        readOnly={disabled}
      />
    </>
  );
}

export function MethodSwitches({ form, disabled }: Omit<Props, 'setup'>): ReactNode {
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
