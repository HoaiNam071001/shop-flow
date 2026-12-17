import {
  variantSchema,
  variantInputSchema,
  updateVariantSchema,
  type OptionGroup,
  type Variant,
} from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { postJson, patchJson } from '@/lib/api-client';

import { VariantFields } from './VariantFields';
import { products, variantsPath } from './data';
import { useVariant, conflict, type Values } from './variant-form';
type Props = { variant?: Variant; groups: OptionGroup[]; token: string; id: string };
export function VariantForm({ variant, groups, token, id }: Props): ReactNode {
  const form = useVariant(variant);
  const client = useQueryClient();
  const path = variantsPath(id);
  const save = useMutation({
    mutationFn: async ({ isActive, ...input }: Values) => {
      const { barcode, basePrice } = input;
      if (variant) {
        return patchJson(path + '/' + variant.id, variantSchema, {
          token,
          body: updateVariantSchema.parse({ barcode, basePrice, isActive }),
        });
      }
      return postJson(path, variantSchema, { token, body: variantInputSchema.parse(input) });
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [products] });
      if (!variant) {
        form.reset();
      }
    },
  });
  const duplicate = conflict(save.error);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        void form.handleSubmit((values) => {
          save.mutate(values);
        })(e);
      }}
    >
      <VariantFields form={form} groups={groups} editing={Boolean(variant)} duplicate={duplicate} />
      {save.isError && !duplicate ? <p role="alert">{t('saveFailed')}</p> : null}
      <button disabled={save.isPending}>{t(variant ? 'saveVariant' : 'add')}</button>
    </form>
  );
}
