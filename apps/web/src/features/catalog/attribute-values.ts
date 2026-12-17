import type { AttributeFieldDescriptor, Attributes } from './attribute-fields';

export function formDefaults(fields: AttributeFieldDescriptor[], initial: Attributes): Attributes {
  return Object.fromEntries(
    fields.map(({ key, dataType, required }) => {
      const value = Object.hasOwn(initial, key) ? initial[key] : undefined;
      if (dataType === 'boolean') {
        return [key, value ?? (required ? false : null)];
      }
      return [key, value ?? ''];
    }),
  );
}

export function toAttributes(fields: AttributeFieldDescriptor[], values: Attributes): Attributes {
  const result: Attributes = {};
  for (const { key, dataType } of fields) {
    const value = values[key];
    if (
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '') ||
      Number.isNaN(value)
    ) {
      continue;
    }
    result[key] = dataType === 'number' && typeof value === 'string' ? Number(value) : value;
  }
  return result;
}
