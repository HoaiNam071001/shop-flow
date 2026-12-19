import { TextField } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { ATTRIBUTE_TYPES } from './attribute-types';
import styles from './product-types.module.css';
import { attributeLabel, formIndex, type TypeForm } from './type-form';

type PreviewRow = { id: string; index: number };

function PreviewField({ index }: Pick<PreviewRow, 'index'>): ReactNode {
  const { control } = useFormContext<TypeForm>();
  const attribute = useWatch({ control, name: `attributes.${formIndex(index)}` });
  if (attribute.deprecated) {
    return null;
  }
  const label = attributeLabel(attribute.label);
  const seen = new Set<string>();
  const options = attribute.options.filter(({ label, value }) => {
    const valid = Boolean(label.trim() && value.trim() && !seen.has(value));
    seen.add(value);
    return valid;
  });
  return ATTRIBUTE_TYPES[attribute.dataType].preview({
    label: attribute.required ? tf('productTypes.previewRequired', { label }) : label,
    required: attribute.required,
    options,
  });
}

export function FormPreview({ rows }: { rows: PreviewRow[] }): ReactNode {
  const id = useId();
  const { control } = useFormContext<TypeForm>();
  const attributes = useWatch({ control, name: 'attributes' });
  return (
    <section className={styles.preview} aria-labelledby={id}>
      <h3 id={id}>{t('productTypes.preview')}</h3>
      <TextField
        label={t('productTypes.previewName')}
        placeholder={t('productTypes.previewNamePlaceholder')}
      />
      {rows.map(({ id: rowId, index }) => (
        <PreviewField key={rowId} index={index} />
      ))}
      {attributes.some(({ deprecated }) => !deprecated) ? null : (
        <span className={styles.hint}>{t('productTypes.previewEmpty')}</span>
      )}
      <span className={styles.hint}>{t('productTypes.previewHint')}</span>
    </section>
  );
}
