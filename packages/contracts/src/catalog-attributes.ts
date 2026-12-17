import { z } from 'zod';

import { type AttributeDefinition } from './catalog';

/** The part of a definition that decides how a value is validated. */
export type AttributeRule = Pick<
  AttributeDefinition,
  'key' | 'dataType' | 'options' | 'required' | 'deprecated'
>;

const ATTRIBUTE_TEXT_MAX_LENGTH = 500;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function valueSchemaFor(rule: AttributeRule): z.ZodType {
  switch (rule.dataType) {
    case 'string':
      return z.string().trim().min(1).max(ATTRIBUTE_TEXT_MAX_LENGTH);
    case 'number':
      return z.number().finite();
    case 'boolean':
      return z.boolean();
    case 'date':
      return z
        .string()
        .regex(ISO_DATE)
        .refine((text) => !Number.isNaN(Date.parse(text)));
    case 'enum': {
      const allowed = (rule.options ?? []).map((option) => option.value);
      return z.string().refine((text) => allowed.includes(text), 'Not an allowed option');
    }
    default: {
      const unreachable: never = rule.dataType;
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
