import { describe, expect, it } from 'vitest';

import {
  attributeDefinitionInputSchema,
  PRODUCT_STATUS_TRANSITIONS,
  buildAttributesSchema,
  createOptionGroupSchema,
  createProductSchema,
  createCategorySchema,
  createProductTypeSchema,
  variantInputSchema,
  type AttributeRule,
} from './index';

const ID = '01912345-6789-7000-8000-000000000001';

const SIZE: AttributeRule = {
  key: 'size',
  dataType: 'enum',
  options: [
    { value: 's', label: 'S' },
    { value: 'm', label: 'M' },
  ],
  required: true,
  deprecated: false,
};
const ORIGIN: AttributeRule = {
  key: 'origin',
  dataType: 'string',
  required: false,
  deprecated: false,
};

describe('attribute definitions', () => {
  it.each(['enum', 'multiselect'])('when a type is %s then options are required', (dataType) => {
    const input = { key: 'size', label: 'Size', dataType };
    expect(attributeDefinitionInputSchema.safeParse(input).success).toBe(false);
    expect(
      attributeDefinitionInputSchema.safeParse({ ...input, options: [{ value: 's', label: 'S' }] })
        .success,
    ).toBe(true);
  });

  it.each(['string', 'text', 'number', 'money', 'boolean', 'date', 'url', 'image'])(
    'when a type is %s then options are refused',
    (dataType) => {
      const input = {
        key: 'weight',
        label: 'Weight',
        dataType,
        options: [{ value: 'a', label: 'A' }],
      };
      expect(attributeDefinitionInputSchema.safeParse(input).success).toBe(false);
    },
  );

  it.each(['enum', 'multiselect'])(
    'when %s option values repeat then the definition is refused',
    (dataType) => {
      const options = [
        { value: 's', label: 'S' },
        { value: 's', label: 'Small' },
      ];
      const input = { key: 'size', label: 'Size', dataType, options };
      expect(attributeDefinitionInputSchema.safeParse(input).success).toBe(false);
    },
  );

  it.each(['text', 'image'])('when %s is filterable then the definition is refused', (dataType) => {
    const input = { key: 'detail', label: 'Detail', dataType };
    expect(attributeDefinitionInputSchema.parse(input).filterable).toBe(false);
    expect(attributeDefinitionInputSchema.safeParse({ ...input, filterable: true }).success).toBe(
      false,
    );
  });

  it.each(['Size', '1size', 'size-x', '', 'a'.repeat(41)])(
    'when the key is %j then it is refused',
    (key) => {
      expect(
        attributeDefinitionInputSchema.safeParse({ key, label: 'x', dataType: 'string' }).success,
      ).toBe(false);
    },
  );

  it('when attribute keys repeat inside a type then the type is refused', () => {
    const attribute = { key: 'size', label: 'Size', dataType: 'string' };
    const input = { key: 'drink', name: 'Drink', attributes: [attribute, attribute] };
    expect(createProductTypeSchema.safeParse(input).success).toBe(false);
  });

  it('when a type is created without extras then behaviors and attributes default to empty', () => {
    expect(createProductTypeSchema.parse({ key: 'drink', name: 'Drink' })).toEqual({
      key: 'drink',
      name: 'Drink',
      behaviors: {},
      attributes: [],
    });
  });
});

describe('buildAttributesSchema', () => {
  const schema = buildAttributesSchema([SIZE, ORIGIN]);

  it('when values match the definitions then they pass unchanged', () => {
    expect(schema.parse({ size: 'm', origin: 'Da Lat' })).toEqual({ size: 'm', origin: 'Da Lat' });
  });

  it('when a required attribute is missing then it is refused', () => {
    expect(schema.safeParse({ origin: 'Da Lat' }).success).toBe(false);
  });

  it('when a value is not an allowed option then it is refused', () => {
    expect(schema.safeParse({ size: 'xl' }).success).toBe(false);
  });

  it('when an attribute is not defined then it is refused', () => {
    expect(schema.safeParse({ size: 's', colour: 'red' }).success).toBe(false);
  });

  it('when a value has the wrong kind then it is refused', () => {
    const typed = buildAttributesSchema([
      { key: 'weight', dataType: 'number', required: false, deprecated: false },
      { key: 'organic', dataType: 'boolean', required: false, deprecated: false },
      { key: 'expires', dataType: 'date', required: false, deprecated: false },
    ]);
    expect(typed.safeParse({ weight: '5' }).success).toBe(false);
    expect(typed.safeParse({ organic: 'yes' }).success).toBe(false);
    expect(typed.safeParse({ expires: '2026-02-30x' }).success).toBe(false);
    expect(typed.safeParse({ weight: 5, organic: true, expires: '2026-12-17' }).success).toBe(true);
  });

  it('when an attribute is deprecated then it is not required but old values still pass', () => {
    const retired = buildAttributesSchema([{ ...SIZE, deprecated: true }]);
    expect(retired.safeParse({}).success).toBe(true);
    expect(retired.safeParse({ size: 'm' }).success).toBe(true);
  });
});

describe('createCategorySchema', () => {
  it('when no parent is given then the category is a root', () => {
    expect(createCategorySchema.parse({ name: 'Coffee' })).toEqual({
      name: 'Coffee',
      parentId: null,
      sort: 0,
    });
  });

  it('when the parent is not a uuid then it is refused', () => {
    expect(createCategorySchema.safeParse({ name: 'x', parentId: 'nope' }).success).toBe(false);
    expect(createCategorySchema.safeParse({ name: 'x', parentId: ID }).success).toBe(true);
  });
});

describe('product contracts', () => {
  const variant = { sku: 'CF-01', basePrice: 25000 };

  it('when a product has no variants then it is refused', () => {
    const input = { productTypeId: ID, name: 'Cà phê', variants: [] };
    expect(createProductSchema.safeParse(input).success).toBe(false);
  });

  it('when a product is created then optional parts default to empty', () => {
    const parsed = createProductSchema.parse({
      productTypeId: ID,
      name: 'Cà phê',
      variants: [variant],
    });
    expect(parsed).toMatchObject({
      categoryId: null,
      taxRateBps: 0,
      attributes: {},
      optionGroupIds: [],
    });
    expect(parsed.variants[0]).toMatchObject({ barcode: null, optionValues: {} });
  });

  it.each([-1, 1.5, Number.NaN])(
    'when the price is %s then the variant is refused',
    (basePrice) => {
      expect(variantInputSchema.safeParse({ ...variant, basePrice }).success).toBe(false);
    },
  );

  it('when the sku has spaces then it is refused', () => {
    expect(variantInputSchema.safeParse({ ...variant, sku: 'CF 01' }).success).toBe(false);
  });

  it('when the tax is above 100% then the product is refused', () => {
    const input = { productTypeId: ID, name: 'x', taxRateBps: 10001, variants: [variant] };
    expect(createProductSchema.safeParse(input).success).toBe(false);
  });

  it('when an option group repeats a value key then it is refused', () => {
    const values = [
      { key: 's', label: 'S' },
      { key: 's', label: 'Small' },
    ];
    expect(createOptionGroupSchema.safeParse({ key: 'size', name: 'Cỡ', values }).success).toBe(
      false,
    );
  });

  it('when a product is moved back to draft then the transition table forbids it', () => {
    expect(PRODUCT_STATUS_TRANSITIONS.active).not.toContain('draft');
    expect(PRODUCT_STATUS_TRANSITIONS.draft).toContain('active');
  });
});
