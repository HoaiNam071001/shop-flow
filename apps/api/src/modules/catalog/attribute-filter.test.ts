import { ATTRIBUTE_NOT_FILTERABLE, type AttributeDefinition } from '@shopflow/contracts';
import { expect, it } from 'vitest';

import { attributeFilter } from './attribute-filter';

const definition: AttributeDefinition = {
  id: '0198a000-0000-7000-8000-000000000001',
  key: 'value',
  label: 'Value',
  dataType: 'multiselect',
  options: [{ value: 'blue', label: 'Blue' }],
  filterable: true,
  deprecated: false,
  required: false,
  sort: 0,
};

it('builds an array containment match for a single multiselect key', () => {
  expect(attributeFilter([definition], 'value', 'blue')).toEqual({ match: { value: ['blue'] } });
  expect(attributeFilter([definition], 'value', 'red')).toHaveProperty('problem');
});

it('keeps money filters as exact safe integers, including zero', () => {
  const money = { ...definition, dataType: 'money' as const, options: undefined };
  expect(attributeFilter([money], 'value', '0')).toEqual({ match: { value: 0 } });
  for (const value of ['-1', '0.5', '1.000000000000000001', String(Number.MAX_SAFE_INTEGER + 1)]) {
    expect(attributeFilter([money], 'value', value)).toHaveProperty('problem');
  }
});

it.each(['text', 'image'] as const)('blocks %s even when the stored flag is on', (dataType) => {
  expect(attributeFilter([{ ...definition, dataType }], 'value', 'blue')).toEqual({
    problem: ATTRIBUTE_NOT_FILTERABLE,
  });
});
