import { zodResolver } from '@hookform/resolvers/zod';
import { buildAttributesSchema, type AttributeDefinition } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';

import { t } from '@/i18n';

import { AttributeField } from './AttributeField';
import styles from './AttributesForm.module.css';
import { attributeFields, type Attributes } from './attribute-fields';
import { formDefaults, toAttributes } from './attribute-values';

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
  const fields = attributeFields(definitions, initialValues);
  const validate = zodResolver(buildAttributesSchema(definitions));
  const { control, handleSubmit } = useForm<Attributes>({
    defaultValues: formDefaults(fields, initialValues),
    mode: 'onBlur',
    resolver: (values, context, options) =>
      validate(toAttributes(fields, values), context, options),
  });
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        void handleSubmit((values) => {
          onSubmit(values);
        })(event);
      }}
    >
      {children}
      {fields.length === 0 ? <p>{t('catalog.empty')}</p> : null}
      {fields.map((field) => (
        <AttributeField key={field.key} definition={field} control={control} />
      ))}
      <Button type="submit" variant="primary" disabled={submitting} loading={submitting}>
        {t(children ? 'save' : 'catalog.save')}
      </Button>
    </form>
  );
}
