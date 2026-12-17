import type { AttributeDefinition } from '@shopflow/contracts';

export function definition(
  key: string,
  overrides: Partial<AttributeDefinition> = {},
): AttributeDefinition {
  return {
    id: crypto.randomUUID(),
    key,
    label: key,
    dataType: 'string',
    required: false,
    filterable: false,
    deprecated: false,
    sort: 0,
    ...overrides,
  };
}
