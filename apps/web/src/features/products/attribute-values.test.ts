import { expect, it } from 'vitest';

import { attributeFields } from './attribute-fields';
import { formDefaults, toAttributes } from './attribute-values';
import { definition } from './definition.fixture';

const fields = attributeFields(
  [
    definition('qty', { dataType: 'number' }),
    definition('flag', { dataType: 'boolean' }),
    definition('note'),
  ],
  {},
);
it('when defaults contain zero and false then both survive the round trip', () => {
  const initial = { qty: 0, flag: false };
  expect(toAttributes(fields, formDefaults(fields, initial))).toStrictEqual(initial);
});
it('when values are blank or NaN then they are omitted', () => {
  expect(toAttributes(fields, { qty: NaN, note: '  ' })).toStrictEqual({});
  expect(toAttributes(fields, { qty: '2.5' })).toStrictEqual({ qty: 2.5 });
});
