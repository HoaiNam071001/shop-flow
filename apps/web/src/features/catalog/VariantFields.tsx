import type { OptionGroup } from '@shopflow/contracts';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import { VariantOption } from './VariantOption';
import type { Values } from './variant-form';
type Props = {
  form: UseFormReturn<Values>;
  groups: OptionGroup[];
  editing: boolean;
  duplicate: boolean;
};
export function VariantFields({ form, groups, editing, duplicate }: Props): ReactNode {
  const {
    register,
    watch,
    formState: { errors },
  } = form;
  const price = watch('basePrice');
  return (
    <fieldset>
      <legend>{t('variants')}</legend>
      <label>
        {t('sku')}
        <input readOnly={editing} {...register('sku')} />
        {errors.sku ? t('catalog.invalid') : null}
      </label>
      {duplicate ? <span role="alert">{t('duplicate')}</span> : null}
      <label>
        {t('barcode')}
        <input
          {...register('barcode', {
            setValueAs: (value: unknown) => (value === '' ? null : value),
          })}
        />
        {errors.barcode ? t('catalog.invalid') : null}
      </label>
      <label>
        {t('price')}
        <input type="number" {...register('basePrice', { valueAsNumber: true })} />
        {errors.basePrice ? t('catalog.invalid') : null}
      </label>
      {Number.isSafeInteger(price) && price >= 0 ? <output>{formatMoney(price)}</output> : null}
      {groups.map((group) => (
        <VariantOption key={group.id} {...{ form, group, editing }} />
      ))}
      {editing ? (
        <label>
          <input type="checkbox" {...register('isActive')} />
          {t('active')}
        </label>
      ) : null}
    </fieldset>
  );
}
