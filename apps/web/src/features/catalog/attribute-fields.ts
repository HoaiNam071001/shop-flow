import type { AttributeDefinition } from '@shopflow/contracts';

const controls = {
  string: 'text',
  number: 'number',
  date: 'date',
  boolean: 'checkbox',
  enum: 'select',
};

export type AttributeFieldDescriptor = AttributeDefinition & { control: string };
export type Attributes = Record<string, unknown>;

export function attributeFields(
  definitions: AttributeDefinition[],
  initial: Attributes,
): AttributeFieldDescriptor[] {
  return definitions
    .filter(
      ({ deprecated, key }) =>
        !deprecated || (Object.hasOwn(initial, key) && initial[key] != null && initial[key] !== ''),
    )
    .map((definition) => ({
      ...definition,
      required: definition.required && !definition.deprecated,
      control: controls[definition.dataType],
    }));
}
