import { BRANCH_TIMEZONES, type BranchDetail } from '@shopflow/contracts';
import { Switch, TextField, Textarea } from '@shopflow/ui';
import { type ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { type BranchFormInput } from './branch-form';
import { timezoneOption } from './branch-labels';
import styles from './branches.module.css';

type BranchFieldsProps = {
  branch?: BranchDetail;
  /** Set when the API refused the code, for example because another branch uses it. */
  codeError?: string;
};

function InfoFields({ branch, codeError }: BranchFieldsProps): ReactNode {
  const { register, formState } = useFormContext<BranchFormInput>();
  const { errors } = formState;
  const locked = branch?.codeLocked ?? false;
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('branches.section.info')}</legend>
      <div className={styles.row2}>
        <TextField
          label={t('branches.field.code')}
          className={styles.codeInput}
          autoComplete="off"
          readOnly={locked}
          error={codeError ?? (errors.code ? t('branches.codeInvalid') : undefined)}
          {...register('code')}
        />
        <TextField
          label={t('branches.field.name')}
          error={errors.name ? t('branches.nameRequired') : undefined}
          {...register('name')}
        />
      </div>
      <span className={styles.hint}>{t(locked ? 'branches.codeLocked' : 'branches.codeHint')}</span>
      <Textarea label={t('branches.field.address')} {...register('address')} />
    </fieldset>
  );
}

function OperationFields(): ReactNode {
  const { register, control } = useFormContext<BranchFormInput>();
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('branches.section.ops')}</legend>
      <FormDropdown
        control={control}
        name="timezone"
        label={t('branches.field.timezone')}
        hint={t('branches.timezoneHint')}
        options={BRANCH_TIMEZONES.map((zone) => ({ value: zone, label: timezoneOption(zone) }))}
      />
      <TextField
        type="time"
        label={t('branches.field.cutoff')}
        hint={t('branches.cutoffHint')}
        {...register('businessDayCutoff')}
      />
      <Controller
        control={control}
        name="pricesIncludeTax"
        render={({ field }) => (
          <div>
            <Switch
              label={t('branches.field.vat')}
              checked={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
            <span className={styles.hint}>{t('branches.vatHint')}</span>
          </div>
        )}
      />
    </fieldset>
  );
}

/** "Thông tin" and "Vận hành" sections of the A50 form. */
export function BranchFields(props: BranchFieldsProps): ReactNode {
  return (
    <>
      <InfoFields {...props} />
      <OperationFields />
    </>
  );
}
