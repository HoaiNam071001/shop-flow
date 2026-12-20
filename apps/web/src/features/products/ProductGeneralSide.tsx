import {
  IMAGE_URL_MAX_LENGTH,
  imageUrlSchema,
  PRODUCT_STATUS_TRANSITIONS,
  type ProductStatus,
} from '@shopflow/contracts';
import type { ReactNode } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { ImagePreviewField } from '@/components/ImagePreviewField';
import { t } from '@/i18n';

import type { ProductFields, ValidProductFields } from './product-form';
import { productStatusLabel } from './product-lookups';
import styles from './products.module.css';

type Props = {
  form: UseFormReturn<ProductFields, unknown, ValidProductFields>;
  status: ProductStatus;
};

export function ProductGeneralSide({ form, status }: Props): ReactNode {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const imageUrl = useWatch({ control, name: 'imageUrl' });
  const image = imageUrlSchema.safeParse(imageUrl.trim()).data;
  const statuses = [status, ...PRODUCT_STATUS_TRANSITIONS[status]];
  return (
    <div className={styles.side}>
      <section className={styles.surface}>
        <h2>{t('products.statusTitle')}</h2>
        <FormDropdown
          control={control}
          name="status"
          label={t('status')}
          options={statuses.map((value) => ({ value, label: productStatusLabel(value) }))}
          hint={t('products.statusHint')}
          error={errors.status?.message}
        />
      </section>
      <section className={styles.surface}>
        <h2>{t('products.image')}</h2>
        {!image ? <p className="sf-hint">{t('products.noImage')}</p> : null}
        <ImagePreviewField
          label={t('products.imageUrl')}
          inputMode="url"
          maxLength={IMAGE_URL_MAX_LENGTH}
          {...register('imageUrl')}
          previewSrc={image}
          error={errors.imageUrl ? t('products.imageError') : undefined}
          hint={t('products.imageHint')}
        />
      </section>
    </div>
  );
}
