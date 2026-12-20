import { zodResolver } from '@hookform/resolvers/zod';
import type { AttributeDefinition, Product, ProductType } from '@shopflow/contracts';
import { useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { t } from '@/i18n';

import { attributeFields, type Attributes } from './attribute-fields';
import { formDefaults } from './attribute-values';
import {
  productDefaults,
  productFormSchema,
  type ProductFields,
  type ValidProductFields,
} from './product-form';
import { HAS_OPTIONS } from './product-lookups';
import { useProductAttributes } from './use-product-attributes';

export type Draft = {
  form: UseFormReturn<ProductFields, unknown, ValidProductFields>;
  attributes: UseFormReturn<Attributes>;
  definition?: ProductType;
  rules: AttributeDefinition[];
  initialAttributes: Attributes;
  values: ProductFields;
  dirty: boolean;
  hasOptions: boolean;
  groupError?: string;
  typeChanged: (id: string) => void;
  optionsChanged: (ids: string[]) => void;
};

function withOptions(rows: ProductFields['variants'], ids: string[]): ProductFields['variants'] {
  return rows.map((row) => ({
    ...row,
    optionValues: Object.fromEntries(
      Object.entries(row.optionValues).filter(([id]) => ids.includes(id)),
    ),
  }));
}

function useDraftForm(product: Product | undefined, types: ProductType[]): Draft['form'] {
  return useForm<ProductFields, unknown, ValidProductFields>({
    mode: 'onBlur',
    resolver: zodResolver(productFormSchema),
    shouldFocusError: false,
    defaultValues: productDefaults(product, types.find(({ isActive }) => isActive)?.id),
  });
}

export function useProductDraft(product: Product | undefined, types: ProductType[]): Draft {
  const form = useDraftForm(product, types);
  useWatch({ control: form.control });
  const values = form.getValues();
  const definition = types.find(({ id }) => id === values.productTypeId);
  const rules = definition?.attributes ?? [];
  const initialAttributes = product?.attributes ?? {};
  const attributes = useProductAttributes(rules, initialAttributes);
  const [groupError, setGroupError] = useState<string>();

  function typeChanged(id: string): void {
    const next = types.find((type) => type.id === id)?.attributes ?? [];
    attributes.reset(formDefaults(attributeFields(next, {}), {}));
    form.setValue('optionGroupIds', [], { shouldDirty: true });
    form.setValue('modifierGroupIds', [], { shouldDirty: true });
    form.setValue('variants', withOptions(form.getValues('variants').slice(0, 1), []), {
      shouldDirty: true,
    });
    setGroupError(undefined);
  }

  function optionsChanged(ids: string[]): void {
    const rows = withOptions(values.variants, ids);
    const combinations = rows.map(({ optionValues }) =>
      JSON.stringify(ids.map((id) => optionValues[id])),
    );
    if (
      ids.length < (values.optionGroupIds?.length ?? 0) &&
      new Set(combinations).size !== rows.length
    ) {
      setGroupError(t('products.removeCollision'));
      return;
    }
    setGroupError(undefined);
    form.setValue('optionGroupIds', ids, { shouldDirty: true });
    form.setValue('variants', rows, { shouldDirty: true });
  }

  return {
    form,
    attributes,
    definition,
    rules,
    initialAttributes,
    values,
    groupError,
    typeChanged,
    optionsChanged,
    dirty: form.formState.isDirty || attributes.formState.isDirty,
    hasOptions: definition?.behaviors[HAS_OPTIONS] === true,
  };
}
