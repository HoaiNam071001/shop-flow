import type { FieldErrors } from 'react-hook-form';

import type { ProductFields } from './product-form';

export const productTabs = ['general', 'attributes', 'variants', 'options', 'scope'] as const;
export type ProductTab = (typeof productTabs)[number];

const generalFields = [
  'name',
  'productTypeId',
  'categoryId',
  'status',
  'imageUrl',
  'taxRateBps',
] as const;

export function hasGeneralError(errors: FieldErrors<ProductFields>): boolean {
  return (
    generalFields.some((field) => Boolean(errors[field])) || Boolean(errors.variants?.[0]?.sku)
  );
}

export function firstInvalid(
  errors: FieldErrors<ProductFields>,
  attributesValid: boolean,
): ProductTab {
  if (hasGeneralError(errors)) {
    return 'general';
  }
  if (!attributesValid) {
    return 'attributes';
  }
  if (errors.variants) {
    return 'variants';
  }
  return errors.scope ? 'scope' : 'options';
}
