import {
  IMAGE_URL_MAX_LENGTH,
  imageUrlSchema,
  PRODUCT_STATUS_TRANSITIONS,
  type ProductStatus,
} from '@shopflow/contracts';
import { Icon, TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import styles from './product-editor.module.css';
import type { ProductFields, ValidProductFields } from './product-form';
import { productStatusLabel } from './product-lookups';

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
        <div className={styles.imagePreview}>
          {image ? (
            <img src={image} alt={t('products.imagePreview')} />
          ) : (
            <>
              <span className={styles.imageEmpty}>
                <Icon name="image" />
              </span>
              <span className="sf-hint">{t('products.noImage')}</span>
            </>
          )}
        </div>
        <TextField
          label={t('products.imageUrl')}
          inputMode="url"
          maxLength={IMAGE_URL_MAX_LENGTH}
          {...register('imageUrl')}
          placeholder={t('products.imagePlaceholder')}
          error={errors.imageUrl ? t('products.imageError') : undefined}
          hint={t('products.imageHint')}
        />
      </section>
    </div>
  );
}
