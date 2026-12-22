import { ACCOUNT_NAME_MAX, ACCOUNT_NUMBER_MAX, VIETQR_BANKS } from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import type { AccountForm } from './account-form';
import styles from './payments.module.css';

/** Banks are the system's VietQR list, not shop data, so the picker has no settings link. */
const BANK_OPTIONS = VIETQR_BANKS.map(({ code, name }) => ({ value: code, label: name }));

type Props = { form: UseFormReturn<AccountForm>; disabled: boolean };

export function AccountFields({ form, disabled }: Props): ReactNode {
  const { register, formState, control } = form;
  return (
    <div className={styles.pair}>
      <FormDropdown
        control={control}
        name="bankCode"
        label={t('payments.account.bank')}
        options={BANK_OPTIONS}
        disabled={disabled}
      />
      <TextField
        {...register('accountNumber')}
        label={t('payments.account.number')}
        inputMode="numeric"
        maxLength={ACCOUNT_NUMBER_MAX}
        error={formState.errors.accountNumber?.message}
        required
        readOnly={disabled}
      />
      <TextField
        {...register('accountName')}
        label={t('payments.account.owner')}
        hint={t('payments.account.ownerHint')}
        maxLength={ACCOUNT_NAME_MAX}
        error={formState.errors.accountName?.message}
        required
        readOnly={disabled}
      />
    </div>
  );
}
