import type { AttributeDefinition } from '@shopflow/contracts';
import type { ReactNode } from 'react';
import type { Control } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { AttributeField } from './AttributeField';
import { attributeFields, type Attributes } from './attribute-fields';
import styles from './product-editor.module.css';

type Props = {
  definitions: AttributeDefinition[];
  typeName?: string;
  initial: Attributes;
  control: Control<Attributes>;
};

export function ProductAttributes({ definitions, typeName, initial, control }: Props): ReactNode {
  const fields = attributeFields(definitions, initial);
  return (
    <section className={styles.surface}>
      <h2>
        {typeName ? tf('products.attributesForType', { name: typeName }) : t('products.attribute')}
      </h2>
      {fields.length === 0 ? <p>{t('catalog.empty')}</p> : null}
      <div className={styles.pair}>
        {fields.map((definition) => (
          <AttributeField key={definition.id} definition={definition} control={control} />
        ))}
      </div>
    </section>
  );
}
