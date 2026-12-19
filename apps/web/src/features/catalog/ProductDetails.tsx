import type { ReactNode } from 'react';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import type { Fields } from './ProductForm';

export function ProductDetails({
  props: { definitions, categories, product },
  form,
}: Fields): ReactNode {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <label>
        {t('name')}
        <input {...register('name')} />
        {errors.name ? t('catalog.invalid') : null}
      </label>
      <FormDropdown
        control={form.control}
        name="productTypeId"
        label={t('type')}
        disabled={Boolean(product)}
        error={errors.productTypeId ? t('catalog.invalid') : undefined}
        options={definitions.map((d) => ({ value: d.id, label: d.name }))}
      />
      <FormDropdown
        control={form.control}
        name="categoryId"
        label={t('category')}
        nullable
        options={[
          { value: '', label: t('none') },
          ...categories
            .filter((c) => c.isActive || c.id === product?.categoryId)
            .map((c) => ({ value: c.id, label: c.name })),
        ]}
      />
      <label>
        {t('tax')}
        <input inputMode="decimal" {...register('taxRateBps')} />
        {errors.taxRateBps ? t('catalog.invalid') : null}
      </label>
    </>
  );
}
