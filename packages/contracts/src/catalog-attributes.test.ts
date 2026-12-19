import { expect, it } from 'vitest';

import {
  ATTRIBUTE_TEXT_MAX_LENGTH,
  ATTRIBUTE_URL_MAX_LENGTH,
  ENUM_OPTIONS_MAX,
  IMAGE_URL_MAX_LENGTH,
  buildAttributesSchema,
  type AttributeRule,
} from './index';

const options = Array.from({ length: ENUM_OPTIONS_MAX + 1 }, (_, index) => ({
  value: `option_${String(index)}`,
  label: `Option ${String(index)}`,
}));
const values = options.map(({ value }) => value);
const link = 'https://example.com/';
const rule = { key: 'value', required: true, deprecated: false };

function schema(dataType: AttributeRule['dataType']) {
  return buildAttributesSchema([{ ...rule, dataType, options }]);
}

it('trims long text and enforces its length after trimming', () => {
  const text = schema('text');
  const value = 'a'.repeat(ATTRIBUTE_TEXT_MAX_LENGTH);
  expect(text.parse({ value: ` ${value} \n` })).toEqual({ value });
  expect(text.safeParse({ value: ' \n ' }).success).toBe(false);
  expect(text.safeParse({ value: `${value}a` }).success).toBe(false);
});

it.each([0, Number.MAX_SAFE_INTEGER])('accepts %s as a money amount in đồng', (value) => {
  expect(schema('money').parse({ value })).toEqual({ value });
});

it.each([-1, 0.5, Number.MAX_SAFE_INTEGER + 1, '1000'])('rejects invalid money %j', (value) => {
  expect(schema('money').safeParse({ value }).success).toBe(false);
});

it('accepts up to the maximum number of distinct allowed selections', () => {
  const value = values.slice(0, ENUM_OPTIONS_MAX);
  expect(schema('multiselect').parse({ value })).toEqual({ value });
  expect(schema('multiselect').safeParse({ value: values }).success).toBe(false);
});

it.each([[], [''], ['missing'], ['option_0', 'option_0'], 'option_0'].map((value) => ({ value })))(
  'rejects invalid selections %j',
  ({ value }) => {
    expect(schema('multiselect').safeParse({ value }).success).toBe(false);
  },
);

it('accepts only HTTPS links within the URL limit', () => {
  const url = schema('url');
  const value = link.padEnd(ATTRIBUTE_URL_MAX_LENGTH, 'a');
  expect(url.parse({ value })).toEqual({ value });
  for (const invalid of [`${value}a`, 'http://example.com', 'https://', '/menu', 'https:///menu']) {
    expect(url.safeParse({ value: invalid }).success).toBe(false);
  }
});

it('accepts HTTPS image locations and internal paths within the image limit', () => {
  const image = schema('image');
  for (const value of [`${link}item.webp`, '/demo/item.webp'.padEnd(IMAGE_URL_MAX_LENGTH, 'a')]) {
    expect(image.parse({ value })).toEqual({ value });
  }
  for (const value of [
    '//example.com/a',
    '/\\example.com/a',
    'http://example.com/a',
    'https://',
    '/a'.padEnd(IMAGE_URL_MAX_LENGTH + 1, 'a'),
  ]) {
    expect(image.safeParse({ value }).success).toBe(false);
  }
});
