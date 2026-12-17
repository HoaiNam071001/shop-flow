import {
  buildAttributesSchema,
  createOptionGroupSchema,
  createProductTypeSchema,
  imageUrlSchema,
  variantInputSchema,
} from '@shopflow/contracts';
import { describe, expect, it } from 'vitest';

import {
  DEMO_CATEGORIES,
  DEMO_PRODUCT_TYPES,
  DEMO_PRODUCTS,
  DEMO_SIZE_GROUP,
} from './demo-catalog';

describe('demo catalog data', () => {
  it('when the product types and size group are parsed then the contracts accept them', () => {
    for (const type of DEMO_PRODUCT_TYPES) {
      expect(createProductTypeSchema.safeParse(type).success).toBe(true);
    }
    expect(createOptionGroupSchema.safeParse(DEMO_SIZE_GROUP).success).toBe(true);
  });

  it.each(DEMO_PRODUCTS.map((product) => [product.name, product] as const))(
    'when "%s" is checked then its type, attributes, image and variants are valid',
    (_name, product) => {
      const type = DEMO_PRODUCT_TYPES.find((candidate) => candidate.key === product.typeKey);
      const definitions = (type?.attributes ?? []).map((attribute, sort) => ({
        ...attribute,
        id: `00000000-0000-7000-8000-${String(sort).padStart(12, '0')}`,
        deprecated: false,
        sort,
      }));

      expect(type).toBeDefined();
      expect(DEMO_CATEGORIES).toContain(product.category);
      expect(buildAttributesSchema(definitions).safeParse(product.attributes).success).toBe(true);
      expect(imageUrlSchema.safeParse(product.image).success).toBe(true);
      for (const { sku, basePrice } of product.variants) {
        expect(variantInputSchema.safeParse({ sku, basePrice }).success).toBe(true);
      }
    },
  );

  it('when every variant is listed then no SKU appears twice', () => {
    const skus = DEMO_PRODUCTS.flatMap((product) => product.variants.map((variant) => variant.sku));

    expect(new Set(skus).size).toBe(skus.length);
  });
});
