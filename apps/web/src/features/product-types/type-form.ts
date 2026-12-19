import {
  ATTRIBUTES_PER_TYPE_MAX,
  CATALOG_KEY_PATTERN,
  CATALOG_NAME_MAX_LENGTH,
  ENUM_OPTIONS_MAX,
  attributeDefinitionInputSchema,
  createProductTypeSchema,
  type AttributeDefinitionInput,
  type ProductType,
} from '@shopflow/contracts';
import { z } from 'zod';

import { t, tf } from '@/i18n';

import { ATTRIBUTE_TYPES } from './attribute-types';
import { BEHAVIORS } from './behavior-definitions';

export const CATALOG_KEY_MAX = 40;
export const KEY_HINT = tf('productTypes.keyHint', { max: CATALOG_KEY_MAX });
const NAME_ERROR = tf('productTypes.nameError', { max: CATALOG_NAME_MAX_LENGTH });
const OPTIONS_ERROR = tf('productTypes.optionsError', { max: ENUM_OPTIONS_MAX });

export function attributeLabel(label: string): string {
  return label.trim() || t('productTypes.newAttribute');
}

const formIndexSchema = z.custom<`${number}`>(
  (value) => typeof value === 'string' && /^\d+$/.test(value),
);

export function formIndex(index: number): `${number}` {
  return formIndexSchema.parse(String(index));
}

const keyInput = z.string().trim().regex(CATALOG_KEY_PATTERN, KEY_HINT);
const nameInput = z.string().trim().min(1, NAME_ERROR).max(CATALOG_NAME_MAX_LENGTH, NAME_ERROR);

function flagDuplicateKeys(keys: string[], context: z.RefinementCtx, field: string): void {
  const seen = new Set<string>();
  keys.forEach((key, index) => {
    if (seen.has(key)) {
      context.addIssue({
        code: 'custom',
        path: [index, field],
        message: t('productTypes.duplicateKey'),
      });
    }
    seen.add(key);
  });
}

const optionList = z
  .array(z.object({ label: nameInput, value: keyInput }))
  .max(ENUM_OPTIONS_MAX, OPTIONS_ERROR)
  .superRefine((options, context) => {
    flagDuplicateKeys(
      options.map(({ value }) => value),
      context,
      'value',
    );
  });

export const attributeFormSchema = attributeDefinitionInputSchema
  .innerType()
  .extend({
    key: keyInput,
    label: nameInput,
    required: z.boolean(),
    filterable: z.boolean(),
    deprecated: z.boolean(),
    options: optionList,
  })
  .superRefine((attribute, context) => {
    if (ATTRIBUTE_TYPES[attribute.dataType].hasOptions && attribute.options.length === 0) {
      context.addIssue({ code: 'custom', path: ['options'], message: OPTIONS_ERROR });
    }
  });

export type AttributeForm = z.infer<typeof attributeFormSchema>;

const attributeList = z
  .array(attributeFormSchema)
  .max(ATTRIBUTES_PER_TYPE_MAX)
  .superRefine((attributes, context) => {
    flagDuplicateKeys(
      attributes.map(({ key }) => key),
      context,
      'key',
    );
  });

export const typeFormSchema = createProductTypeSchema
  .innerType()
  .pick({ key: true, name: true })
  .extend({
    key: keyInput,
    name: nameInput,
    behaviors: z.record(z.boolean()),
    attributes: attributeList,
  });
export type TypeForm = z.infer<typeof typeFormSchema>;

export const NEW_ATTRIBUTE: AttributeForm = {
  key: '',
  label: '',
  dataType: 'string',
  required: false,
  filterable: false,
  deprecated: false,
  options: [],
};

export function formValues(type?: ProductType): TypeForm {
  const flags = type?.behaviors;
  return {
    key: type?.key ?? '',
    name: type?.name ?? '',
    behaviors: Object.fromEntries(BEHAVIORS.map(({ key }) => [key, flags?.[key] ?? false])),
    attributes: [...(type?.attributes ?? [])]
      .sort((a, b) => a.sort - b.sort)
      .map(({ key, label, required, filterable, dataType, deprecated, options }) => ({
        key,
        label,
        required,
        filterable,
        dataType,
        deprecated,
        options: options ?? [],
      })),
  };
}

export function attributeInput(form: AttributeForm): AttributeDefinitionInput {
  const { key, label, dataType, required, options } = form;
  const rules = ATTRIBUTE_TYPES[dataType];
  return attributeDefinitionInputSchema.parse({
    key,
    label,
    dataType,
    required,
    filterable: rules.filterable && form.filterable,
    options: rules.hasOptions ? options : undefined,
  });
}
