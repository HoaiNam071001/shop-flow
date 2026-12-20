import { type ReactNode } from 'react';
import { useController, type Control } from 'react-hook-form';
import { z } from 'zod';

import { CheckboxGroup } from '@/components/CheckboxGroup';
import { FormDropdown } from '@/components/FormDropdown';
import { SettingsLink } from '@/components/SettingsLink';
import { t, tf } from '@/i18n';

import { BooleanAttribute } from './BooleanAttribute';
import { ScalarAttribute } from './ScalarAttribute';
import type { AttributeFieldDescriptor, Attributes } from './attribute-fields';
import { productLinks } from './product-links';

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

function attributeDropdown(
  { definition, control }: Props,
  { label, error, hint }: Pick<ReturnType<typeof useBinding>, 'label' | 'error' | 'hint'>,
): ReactNode {
  const { required, deprecated, options = [] } = definition;
  return (
    <FormDropdown
      control={control}
      name={definition.key}
      label={label}
      error={error}
      hint={hint}
      disabled={deprecated}
      manage={productLinks.attributes}
      options={
        required ? options : [{ value: EMPTY_CHOICE, label: t('catalog.choose') }, ...options]
      }
      placeholder={t('catalog.choose')}
    />
  );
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
    return attributeDropdown({ definition, control }, { label, error, hint });
  }
  if (kind === 'checkbox-group') {
    return (
      <div>
        <CheckboxGroup
          {...common}
          options={options}
          value={selectionSchema.safeParse(value).data ?? []}
          onBlur={input.onBlur}
        />
        <SettingsLink link={productLinks.attributes} />
      </div>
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
