import type { AttributeDefinition } from '@shopflow/contracts';
import type { ReactNode } from 'react';
import type { Control } from 'react-hook-form';

import { t } from '@/i18n';

import { AttributeField } from './AttributeField';
import { attributeFields, type Attributes } from './attribute-fields';
import styles from './products.module.css';

type Props = {
  definitions: AttributeDefinition[];
  initial: Attributes;
  control: Control<Attributes>;
};

export function ProductAttributes({ definitions, initial, control }: Props): ReactNode {
  const fields = attributeFields(definitions, initial);
  return (
    <section className={styles.surface}>
      <h2>{t('products.attribute')}</h2>
      {fields.length === 0 ? <p>{t('catalog.empty')}</p> : null}
      <div className={styles.pair}>
        {fields.map((definition) => (
          <AttributeField key={definition.id} definition={definition} control={control} />
        ))}
      </div>
    </section>
  );
}
