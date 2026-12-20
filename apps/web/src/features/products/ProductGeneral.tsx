import {
  PRODUCT_NAME_MAX_LENGTH,
  type Category,
  type Product,
  type ProductType,
} from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { ProductBehaviors } from './ProductBehaviors';
import { ProductGeneralSide } from './ProductGeneralSide';
import styles from './product-editor.module.css';
import { fieldError } from './product-field-errors';
import type { ProductFields, ValidProductFields } from './product-form';
import { productLinks } from './product-links';
import { categoryOptions, EMPTY } from './product-lookups';

type Props = {
  form: UseFormReturn<ProductFields, unknown, ValidProductFields>;
  product?: Product;
  references: { types: ProductType[]; categories: Category[] };
  definition?: ProductType;
  skuLocked: boolean;
  onTypeChange: (id: string) => void;
};

function availableTypes(
  types: ProductType[],
  current?: string,
): { value: string; label: string }[] {
  return types
    .filter(({ isActive, id }) => isActive || id === current)
    .map(({ id, name }) => ({ value: id, label: name }));
}

function categoryAndTax(form: Props['form'], categories: Category[]): ReactNode {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  return (
    <div className={styles.pair}>
      <FormDropdown
        control={control}
        name="categoryId"
        label={t('products.category')}
        manage={productLinks.categories}
        nullable
        options={[
          { value: EMPTY, label: t('products.noCategory') },
          ...categoryOptions(categories),
        ]}
        error={fieldError(errors.categoryId, 'invalid')}
      />
      <TextField
        label={t('products.vat')}
        inputMode="decimal"
        required
        {...register('taxRateBps')}
        error={fieldError(errors.taxRateBps, 'products.vatError')}
      />
    </div>
  );
}

function skuAndType({ form, product, references, skuLocked, onTypeChange }: Props): ReactNode {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  return (
    <div className={styles.pair}>
      <TextField
        label={t('products.mainSku')}
        required
        readOnly={skuLocked}
        hint={t('products.mainSkuHelp')}
        {...register('variants.0.sku')}
        error={fieldError(errors.variants?.[0]?.sku, 'products.skuInvalid')}
      />
      <FormDropdown
        control={control}
        name="productTypeId"
        label={t('products.type')}
        manage={productLinks.types}
        disabled={Boolean(product)}
        hint={t(product ? 'products.typeLocked' : 'products.typeHint')}
        error={fieldError(errors.productTypeId, 'invalid')}
        options={availableTypes(references.types, product?.productTypeId)}
        onValueChange={onTypeChange}
      />
    </div>
  );
}

export function ProductGeneral(props: Props): ReactNode {
  const { form, product, references, definition } = props;
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <div className={styles.grid}>
      <section className={styles.surface}>
        <h2>{t('products.information')}</h2>
        <TextField
          label={t('products.name')}
          required
          maxLength={PRODUCT_NAME_MAX_LENGTH}
          {...register('name')}
          error={fieldError(errors.name, 'invalid')}
        />
        {skuAndType(props)}
        <ProductBehaviors definition={definition} />
        {categoryAndTax(form, references.categories)}
      </section>
      <ProductGeneralSide form={form} status={product?.status ?? 'draft'} />
    </div>
  );
}
