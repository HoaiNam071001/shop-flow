import { buildAttributesSchema, type Product } from '@shopflow/contracts';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { t } from '@/i18n';
import { PRODUCTS_PATH } from '@/lib/catalog-api';

import { attributeFields } from './attribute-fields';
import { formDefaults, toAttributes } from './attribute-values';
import { mayEditScope, type ProductAccess } from './product-access';
import { scopeError } from './product-errors';
import { productDefaults, type DraftVariant, type ValidProductFields } from './product-form';
import { firstInvalid, type ProductTab } from './product-tabs';
import { saveProduct, VariantWriteError } from './product-write';
import { ProductCheckpoint } from './product-write-variants';
import type { Draft } from './use-product-draft';

export type ProductSave = {
  mutation: UseMutationResult<Product, Error, ValidProductFields>;
  validationError: boolean;
  partial: boolean;
  busy: boolean;
  saved?: Product;
  storedRows: DraftVariant[];
  save: () => Promise<Product | undefined>;
};

type Snapshot = ReturnType<ProductCheckpoint['snapshot']>;

function storedRows(draft: Draft, { product, aliases }: Snapshot): DraftVariant[] {
  return draft.values.variants.flatMap((row) => {
    const persisted = product?.variants.find(({ id }) => id === (aliases.get(row.key) ?? row.key));
    return persisted ? [{ ...row, optionValues: persisted.optionValues }] : [];
  });
}

function reportError(
  draft: Draft,
  error: unknown,
  scopeChanged: boolean,
  setTab: (tab: ProductTab) => void,
): void {
  if (error instanceof VariantWriteError) {
    const index = draft.form.getValues('variants').findIndex(({ key }) => key === error.key);
    if (index >= 0) {
      draft.form.setError(index === 0 ? 'variants.0.sku' : 'variants', {
        type: 'server',
        message: t('products.duplicateVariant'),
      });
    }
    setTab(index === 0 ? 'general' : 'variants');
  } else if (scopeChanged && scopeError(error) !== t('saveFailed')) {
    draft.form.setError('scope', { type: 'server', message: scopeError(error) });
    setTab('scope');
  }
}

export function useProductSave(
  draft: Draft,
  access: ProductAccess,
  product: Product | undefined,
  setTab: (tab: ProductTab) => void,
): ProductSave {
  const { form, attributes, rules, initialAttributes } = draft;
  const [progress] = useState(() => new ProductCheckpoint(product));
  const [snapshot, setSnapshot] = useState(() => progress.snapshot());
  const [validationError, setValidationError] = useState(false);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (fields: ValidProductFields) => {
      const values = toAttributes(
        attributeFields(rules, initialAttributes),
        attributes.getValues(),
      );
      return saveProduct(
        { fields, attributes: buildAttributesSchema(rules).parse(values) },
        progress,
        access.token,
      );
    },
  });
  const save = useSubmitHandler(
    { ...draft, access, snapshot, setTab },
    {
      mutate: mutation.mutateAsync,
      validate: setValidationError,
      report: () => {
        setSnapshot(progress.snapshot());
      },
    },
    progress,
    (result) => {
      setSnapshot(progress.snapshot());
      client.setQueryData([PRODUCTS_PATH, access.userId, result.id], result);
      return client.invalidateQueries({ queryKey: [PRODUCTS_PATH, access.userId, 'list'] });
    },
  );
  return {
    mutation,
    validationError,
    save,
    saved: snapshot.product,
    partial: snapshot.wrote && mutation.isError,
    busy: form.formState.isSubmitting || mutation.isPending,
    storedRows: storedRows(draft, snapshot),
  };
}

type SubmitContext = Draft & {
  access: ProductAccess;
  snapshot: Snapshot;
  setTab: (tab: ProductTab) => void;
};
type SubmitCallbacks = {
  mutate: (fields: ValidProductFields) => Promise<Product>;
  validate: (invalid: boolean) => void;
  report: () => void;
};

function useSubmitHandler(
  state: SubmitContext,
  callbacks: SubmitCallbacks,
  progress: ProductCheckpoint,
  onSaved: (result: Product) => Promise<void>,
): ProductSave['save'] {
  const submitting = useRef(false);
  return async () => {
    if (submitting.current || !state.access.manage) {
      return undefined;
    }
    submitting.current = true;
    callbacks.validate(false);
    let result: Product | undefined;
    try {
      await state.form.handleSubmit(
        async (fields) => {
          result = await submitProduct(fields, state, callbacks);
        },
        async (errors) => {
          callbacks.validate(true);
          state.setTab(firstInvalid(errors, await state.attributes.trigger()));
        },
      )();
      if (result) {
        progress.clear();
        await onSaved(result);
      }
      return result;
    } finally {
      submitting.current = false;
    }
  };
}

async function submitProduct(
  fields: ValidProductFields,
  state: SubmitContext,
  callbacks: SubmitCallbacks,
): Promise<Product | undefined> {
  const { form, attributes, snapshot, setTab, access } = state;
  const scopeChanged = JSON.stringify(snapshot.product?.scope) !== JSON.stringify(fields.scope);
  if (scopeChanged && !mayEditScope(access, fields.scope)) {
    form.setError('scope', { type: 'server', message: t('products.scopeRestricted') });
    setTab('scope');
    return undefined;
  }
  if (!(await attributes.trigger())) {
    setTab('attributes');
    callbacks.validate(true);
    return undefined;
  }
  try {
    const result = await callbacks.mutate(fields);
    form.reset(productDefaults(result));
    attributes.reset(
      formDefaults(attributeFields(state.rules, result.attributes), result.attributes),
    );
    return result;
  } catch (error) {
    callbacks.report();
    reportError(state, error, scopeChanged, setTab);
    return undefined;
  }
}
