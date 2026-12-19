import { Dropdown } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { t } from '@/i18n';

import { AttributeFlags } from './AttributeFlags';
import { AttributeOptions } from './AttributeOptions';
import { ATTRIBUTE_TYPES, DATA_TYPE_OPTIONS } from './attribute-types';
import { formIndex, type TypeForm } from './type-form';

type Props = { index: number; locked: boolean; immutable: boolean };

export function AttributeDataFields({ index, locked, immutable }: Props): ReactNode {
  const { control, setValue } = useFormContext<TypeForm>();
  const path = `attributes.${formIndex(index)}` as const;
  const dataType = useWatch({ control, name: `${path}.dataType` });
  const rules = ATTRIBUTE_TYPES[dataType];
  return (
    <>
      <Controller
        control={control}
        name={`${path}.dataType`}
        render={({ field }) => (
          <Dropdown
            label={t('productTypes.dataType')}
            value={field.value}
            options={DATA_TYPE_OPTIONS}
            disabled={immutable}
            onChange={(value) => {
              const definition = DATA_TYPE_OPTIONS.find((option) => option.value === value);
              if (definition) {
                if (!ATTRIBUTE_TYPES[definition.value].hasOptions) {
                  setValue(`${path}.options`, []);
                }
                if (!ATTRIBUTE_TYPES[definition.value].filterable) {
                  setValue(`${path}.filterable`, false);
                }
                field.onChange(definition.value);
              }
            }}
          />
        )}
      />
      {rules.hasOptions ? <AttributeOptions key={index} index={index} locked={immutable} /> : null}
      <AttributeFlags path={path} locked={locked} filterable={rules.filterable} />
    </>
  );
}
