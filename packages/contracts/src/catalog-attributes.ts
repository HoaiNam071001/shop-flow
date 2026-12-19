import { z } from 'zod';

import { ENUM_OPTIONS_MAX, type AttributeDefinition } from './catalog';
import { attributeImageSchema, attributeUrlSchema } from './catalog-links';
import { nonNegativeMoneySchema } from './money';

/** The part of a definition that decides how a value is validated. */
export type AttributeRule = Pick<
  AttributeDefinition,
  'key' | 'dataType' | 'options' | 'required' | 'deprecated'
>;

export const ATTRIBUTE_STRING_MAX_LENGTH = 500;
export const ATTRIBUTE_TEXT_MAX_LENGTH = 2000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function attributeOptionSchema(options: AttributeRule['options']): z.ZodType<string> {
  const allowed = new Set(options?.map(({ value }) => value));
  return z
    .string()
    .min(1)
    .refine((value) => allowed.has(value), 'Not an allowed option');
}

function valueSchemaFor(rule: AttributeRule): z.ZodType {
  const { dataType, options } = rule;
  if (dataType === 'enum' || dataType === 'multiselect') {
    return selectionSchemaFor(dataType, options);
  }
  return scalarSchemas[dataType];
}

const scalarSchemas: Record<
  Exclude<AttributeRule['dataType'], 'enum' | 'multiselect'>,
  z.ZodType
> = {
  string: z.string().trim().min(1).max(ATTRIBUTE_STRING_MAX_LENGTH),
  text: z.string().trim().min(1).max(ATTRIBUTE_TEXT_MAX_LENGTH),
  number: z.number().finite(),
  money: nonNegativeMoneySchema,
  boolean: z.boolean(),
  date: z
    .string()
    .regex(ISO_DATE)
    .refine((text) => !Number.isNaN(Date.parse(text))),
  url: attributeUrlSchema,
  image: attributeImageSchema,
};

function selectionSchemaFor(
  dataType: 'enum' | 'multiselect',
  options: AttributeRule['options'],
): z.ZodType {
  const option = attributeOptionSchema(options);
  switch (dataType) {
    case 'enum':
      return option;
    case 'multiselect':
      return z
        .array(option)
        .min(1)
        .max(ENUM_OPTIONS_MAX)
        .refine((values) => new Set(values).size === values.length, 'Selections must be unique');
    default: {
      const unreachable: never = dataType;
      throw new Error(`Unhandled attribute type ${String(unreachable)}`);
    }
  }
}

/**
 * Builds the validator for a product's `attributes` from its type's definitions. The same
 * function runs on the API (the authority) and in the web form, so both agree.
 *
 * Unknown keys are rejected. A deprecated attribute is never required, but a value already stored
 * for it still validates, so old products stay editable after a definition is retired.
 */
export function buildAttributesSchema(
  rules: readonly AttributeRule[],
): z.ZodType<Record<string, unknown>> {
  const shape: Record<string, z.ZodType> = {};
  for (const rule of rules) {
    const value = valueSchemaFor(rule);
    shape[rule.key] = rule.required && !rule.deprecated ? value : value.optional();
  }
  return z.object(shape).strict();
}
