import { type AttributeDefinition } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { ProductAttributes } from './ProductAttributes';
import { type Attributes } from './attribute-fields';
import styles from './products.module.css';
import { useProductAttributes } from './use-product-attributes';

type Props = {
  definitions: AttributeDefinition[];
  initialValues: Attributes;
  onSubmit: (values: Attributes) => void;
  submitting: boolean;
  children?: ReactNode;
};

export function AttributesForm({
  definitions,
  initialValues,
  onSubmit,
  submitting,
  children,
}: Props): ReactNode {
  const { control, handleSubmit } = useProductAttributes(definitions, initialValues);
  return (
    <form
      className={styles.page}
      noValidate
      onSubmit={(event) => {
        void handleSubmit((values) => {
          onSubmit(values);
        })(event);
      }}
    >
      {children}
      <ProductAttributes definitions={definitions} initial={initialValues} control={control} />
      <Button type="submit" variant="primary" disabled={submitting} loading={submitting}>
        {t(children ? 'save' : 'catalog.save')}
      </Button>
    </form>
  );
}
