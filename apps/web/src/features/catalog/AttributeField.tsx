import { Dropdown } from '@shopflow/ui';
import { type ReactNode } from 'react';
import { useController, type Control } from 'react-hook-form';
import { z } from 'zod';

import { CheckboxGroup } from '@/components/CheckboxGroup';
import { t, tf } from '@/i18n';

import { BooleanAttribute } from './BooleanAttribute';
import { ScalarAttribute } from './ScalarAttribute';
import type { AttributeFieldDescriptor, Attributes } from './attribute-fields';

type Props = { definition: AttributeFieldDescriptor; control: Control<Attributes> };

const selectionSchema = z.array(z.string());
const EMPTY_CHOICE = '';

function useBinding({ definition, control }: Props) {
  const { key, required, deprecated } = definition;
  const {
    field: { value, ...input },
    fieldState,
  } = useController({ name: key, control });
  const label = required ? tf('catalog.required', { label: definition.label }) : definition.label;
  const error = fieldState.invalid ? t('catalog.invalid') : undefined;
  const hint = deprecated ? t('catalog.retired') : undefined;
  return { input, value, label, error, hint };
}

export function AttributeField({ definition, control }: Props): ReactNode {
  const { input, value, label, error, hint } = useBinding({ definition, control });
  const { required, deprecated, options = [], control: kind } = definition;
  const common = { label, error, hint, disabled: deprecated, onChange: input.onChange };
  if (kind === 'checkbox') {
    return (
      <BooleanAttribute {...input} {...common} checked={value === true} aria-required={required} />
    );
  }
  if (kind === 'select') {
    return (
      <div onBlur={input.onBlur}>
        <Dropdown
          {...common}
          value={typeof value === 'string' ? value : EMPTY_CHOICE}
          options={
            required ? options : [{ value: EMPTY_CHOICE, label: t('catalog.choose') }, ...options]
          }
          placeholder={t('catalog.choose')}
        />
      </div>
    );
  }
  if (kind === 'checkbox-group') {
    return (
      <CheckboxGroup
        {...common}
        options={options}
        value={selectionSchema.safeParse(value).data ?? []}
        onBlur={input.onBlur}
      />
    );
  }
  const current = typeof value === 'string' || typeof value === 'number' ? value : '';
  return (
    <ScalarAttribute
      {...input}
      {...{ label, error, hint }}
      kind={kind}
      value={current}
      required={required}
      readOnly={deprecated}
    />
  );
}
