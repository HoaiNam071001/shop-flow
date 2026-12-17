import { expect, it } from 'vitest';

import { attributeFields } from './attribute-fields';
import { definition } from './definition.fixture';

it('when a retired flag is false then it remains visible and optional', () => {
  const flag = definition('flag', { deprecated: true, required: true, dataType: 'boolean' });
  expect(attributeFields([flag], {})).toEqual([]);
  expect(attributeFields([flag], { flag: false })).toMatchObject([
    { control: 'checkbox', required: false },
  ]);
});
