import type { AttributeFieldDescriptor, Attributes } from './attribute-fields';

export function formDefaults(fields: AttributeFieldDescriptor[], initial: Attributes): Attributes {
  return Object.fromEntries(
    fields.map(({ key, dataType, required }) => {
      const value = Object.hasOwn(initial, key) ? initial[key] : undefined;
      if (dataType === 'boolean') {
        return [key, value ?? (required ? false : null)];
      }
      if (dataType === 'multiselect') {
        return [key, value ?? []];
      }
      return [key, value ?? ''];
    }),
  );
}

export function toAttributes(fields: AttributeFieldDescriptor[], values: Attributes): Attributes {
  const result: Attributes = {};
  for (const { key, dataType } of fields) {
    const value = values[key];
    if (isBlank(value)) {
      continue;
    }
    if (dataType === 'multiselect' && Array.isArray(value) && value.length === 0) {
      continue;
    }
    const numeric = dataType === 'number' || dataType === 'money';
    result[key] = numeric && typeof value === 'string' ? Number(value) : value;
  }
  return result;
}

function isBlank(value: unknown): boolean {
  return value == null || Number.isNaN(value) || (typeof value === 'string' && value.trim() === '');
}
