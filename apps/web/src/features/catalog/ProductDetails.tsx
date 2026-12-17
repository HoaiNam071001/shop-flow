import type { ReactNode } from 'react';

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
      <label>
        {t('type')}
        <select disabled={Boolean(product)} {...register('productTypeId')}>
          {definitions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        {errors.productTypeId ? t('catalog.invalid') : null}
      </label>
      <label>
        {t('category')}
        <select {...register('categoryId', { setValueAs: (v: unknown) => (v === '' ? null : v) })}>
          <option value="">{t('none')}</option>
          {categories
            .filter((c) => c.isActive || c.id === product?.categoryId)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        {t('tax')}
        <input inputMode="decimal" {...register('taxRateBps')} />
        {errors.taxRateBps ? t('catalog.invalid') : null}
      </label>
    </>
  );
}
