import type { AttributeDataType, AttributeDefinition } from '@shopflow/contracts';

type Control =
  | 'text'
  | 'textarea'
  | 'number'
  | 'money'
  | 'date'
  | 'checkbox'
  | 'select'
  | 'checkbox-group'
  | 'url'
  | 'image';

const controls: Record<AttributeDataType, Control> = {
  string: 'text',
  text: 'textarea',
  number: 'number',
  money: 'money',
  date: 'date',
  boolean: 'checkbox',
  enum: 'select',
  multiselect: 'checkbox-group',
  url: 'url',
  image: 'image',
};

export type AttributeFieldDescriptor = AttributeDefinition & { control: Control };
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
