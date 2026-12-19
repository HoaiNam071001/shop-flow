import { ENUM_OPTIONS_MAX } from '@shopflow/contracts';
import { Button, IconButton } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';
import { useFieldArray, useFormContext, useFormState } from 'react-hook-form';

import { t, tf } from '@/i18n';

import { TypeTextField } from './TypeTextField';
import styles from './product-types.module.css';
import { formIndex, type TypeForm } from './type-form';

type Props = { index: number; locked: boolean };
type OptionRowProps = {
  path: `attributes.${number}.options.${number}`;
  option: number;
  locked: boolean;
  onRemove: () => void;
};

function OptionRow({ path, option, locked, onRemove }: OptionRowProps): ReactNode {
  return (
    <div className={styles.option}>
      <TypeTextField label="productTypes.optionName" name={`${path}.label`} readOnly={locked} />
      <TypeTextField
        label="productTypes.optionKey"
        name={`${path}.value`}
        kind="key"
        readOnly={locked}
      />
      {locked ? null : (
        <IconButton
          icon="x"
          size="sm"
          label={tf('productTypes.removeOption', { number: option + 1 })}
          onClick={onRemove}
        />
      )}
    </div>
  );
}

export function AttributeOptions({ index, locked }: Props): ReactNode {
  const id = useId();
  const { control } = useFormContext<TypeForm>();
  const name = `attributes.${formIndex(index)}.options` as const;
  const { fields, append, remove } = useFieldArray({ control, name });
  const { errors } = useFormState({ control, name });
  const issue = errors.attributes?.[index]?.options;
  const error = issue?.root?.message ?? issue?.message;
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('productTypes.options')}</legend>
      {fields.map((field, option) => (
        <OptionRow
          key={field.id}
          path={`${name}.${formIndex(option)}`}
          option={option}
          locked={locked}
          onRemove={() => {
            remove(option);
          }}
        />
      ))}
      {error ? (
        <span className={styles.error} id={id} role="alert">
          {error}
        </span>
      ) : null}
      {locked ? null : (
        <div>
          <Button
            size="sm"
            variant="secondary"
            aria-describedby={error ? id : undefined}
            disabled={fields.length >= ENUM_OPTIONS_MAX}
            onClick={() => {
              append(
                { label: '', value: '' },
                { focusName: `${name}.${formIndex(fields.length)}.label` },
              );
            }}
          >
            {t('productTypes.addOption')}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
