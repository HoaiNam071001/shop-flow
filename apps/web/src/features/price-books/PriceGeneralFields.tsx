import { PRICE_BOOK_NAME_MAX_LENGTH, PRICE_PRIORITY_MAX } from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import { PriceBookScopeField } from './PriceBookScopeField';
import type { PriceBookAccess } from './price-book-access';
import type { BookFields, BookFormOutput } from './price-book-form';
import styles from './price-books.module.css';

type Props = {
  form: UseFormReturn<BookFields, unknown, BookFormOutput>;
  access: PriceBookAccess;
  disabled: boolean;
};
const TIMESTAMP_STEP = 0.001;
const TIME_FIELDS = [
  { name: 'validFrom', label: 'prices.from', hint: 'prices.fromHelp', error: 'prices.timeError' },
  { name: 'validTo', label: 'prices.to', hint: 'prices.toHelp', error: 'prices.rangeError' },
] as const;

function timingFields({ register, formState: { errors } }: Props['form']): ReactNode {
  return TIME_FIELDS.map(({ name, label, hint, error }) => (
    <TextField
      key={name}
      label={t(label)}
      type="datetime-local"
      step={TIMESTAMP_STEP}
      hint={t(hint)}
      error={errors[name] ? t(error) : undefined}
      {...register(name)}
    />
  ));
}

export function PriceGeneralFields({ form, access, disabled }: Props): ReactNode {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <section className={styles.surface} aria-labelledby="price-info">
      <div className={styles.heading}>
        <h2 id="price-info">{t('prices.info')}</h2>
        <span className={styles.hint}>{t('prices.timezone')}</span>
      </div>
      <fieldset className={styles.fieldset} disabled={disabled}>
        <legend className={styles.srOnly}>{t('prices.settings')}</legend>
        <div className={styles.grid}>
          <TextField
            label={t('prices.name')}
            maxLength={PRICE_BOOK_NAME_MAX_LENGTH}
            required
            error={errors.name ? t('prices.nameError') : undefined}
            {...register('name')}
          />
          <PriceBookScopeField form={form} access={access} disabled={disabled} />
          {timingFields(form)}
          <TextField
            label={t('prices.priority')}
            type="number"
            min={0}
            max={PRICE_PRIORITY_MAX}
            step={1}
            hint={t('prices.priorityHelp')}
            error={errors.priority ? t('prices.priorityError') : undefined}
            {...register('priority', { valueAsNumber: true })}
            required
          />
          <label className="sf-switch">
            <input type="checkbox" role="switch" {...register('isActive')} />
            <span className="sf-track" aria-hidden="true" />
            <span>{t('prices.enabled')}</span>
          </label>
        </div>
      </fieldset>
    </section>
  );
}
