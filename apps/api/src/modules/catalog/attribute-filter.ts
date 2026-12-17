import { type AttributeDefinition } from '@shopflow/contracts';

export type AttributeMatch = Record<string, string | number | boolean>;
export type AttributeFilterResult = { match: AttributeMatch } | { problem: string };

const BOOLEAN_TEXT: Readonly<Record<string, boolean>> = { true: true, false: false };

/**
 * Reads a query-string value with the attribute's data type, so the filter matches what
 * `buildAttributesSchema` stored (`12` as a number, `true` as a boolean). Only `filterable`
 * attributes can be filtered: those are the ones the GIN index is meant for.
 */
export function attributeFilter(
  definitions: AttributeDefinition[],
  key: string,
  raw: string,
): AttributeFilterResult {
  const definition = definitions.find((candidate) => candidate.key === key);
  if (!definition?.filterable) {
    return { problem: 'This attribute cannot be used as a filter' };
  }
  const value = readValue(definition, raw);
  return value === undefined
    ? { problem: 'The value does not match the attribute type' }
    : { match: { [key]: value } };
}

function readValue(
  definition: AttributeDefinition,
  raw: string,
): string | number | boolean | undefined {
  switch (definition.dataType) {
    case 'number': {
      const value = Number(raw);
      return raw.trim() !== '' && Number.isFinite(value) ? value : undefined;
    }
    case 'boolean':
      return BOOLEAN_TEXT[raw];
    case 'enum':
      return definition.options?.some((option) => option.value === raw) ? raw : undefined;
    case 'string':
    case 'date':
      return raw;
    default: {
      const unreachable: never = definition.dataType;
      return unreachable;
    }
  }
}
