import { zodResolver } from '@hookform/resolvers/zod';
import {
  PRODUCT_STATUS_TRANSITIONS,
  createProductSchema,
  updateProductSchema,
  productSchema,
  variantInputSchema,
  type Category,
} from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ROUTES } from '@/app/routes';
import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';
import { patchJson, postJson } from '@/lib/api-client';

import { AttributesForm } from './AttributesForm';
import { FirstVariant } from './FirstVariant';
import { ProductDetails } from './ProductDetails';
import type { Attributes } from './attribute-fields';
import { productPath, products, type editorData } from './data';
import { useVariant, conflict } from './variant-form';
export type Fields = { props: Props } & Pick<ReturnType<typeof useProduct>, 'variant' | 'form'>;
type Props = Awaited<ReturnType<typeof editorData>> & { categories: Category[]; token: string };
const scale = 100;
const schema = createProductSchema.omit({ variants: true, attributes: true }).extend({
  categoryId: createProductSchema.shape.categoryId.removeDefault(),
  taxRateBps: z
    .string()
    .regex(/^\d+(?:[.,]\d{1,2})?$/)
    .transform((value) => Math.round(Number(value.replace(',', '.')) * scale))
    .pipe(createProductSchema.shape.taxRateBps.removeDefault()),
  optionGroupIds: createProductSchema.shape.optionGroupIds.removeDefault(),
  status: productSchema.shape.status,
});
function useDetails(props: Props) {
  const { product } = props;
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    mode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: product
      ? {
          name: product.name,
          status: product.status,
          categoryId: product.categoryId,
          productTypeId: product.productTypeId,
          optionGroupIds: product.optionGroupIds,
          taxRateBps: String(product.taxRateBps / scale),
        }
      : {
          name: '',
          status: 'draft',
          categoryId: null,
          productTypeId: props.definitions[0]?.id,
          optionGroupIds: [],
          taxRateBps: '0',
        },
  });
  return form;
}
function useProduct(props: Props) {
  const { product, token } = props;
  const client = useQueryClient();
  const variant = useVariant();
  const form = useDetails(props);
  const save = useMutation({
    mutationFn: async (attributes: Attributes) => {
      const { name, status, categoryId, taxRateBps, productTypeId, optionGroupIds } = schema.parse(
        form.getValues(),
      );
      const shared = { name, categoryId, taxRateBps, attributes };
      if (product) {
        const body = updateProductSchema.parse({
          ...shared,
          status: status === product.status ? undefined : status,
        });
        return patchJson(productPath(product.id), productSchema, { token, body });
      }
      const { sku, barcode, basePrice, optionValues } = variant.getValues();
      const first = variantInputSchema.parse({ sku, barcode, basePrice, optionValues });
      const body = createProductSchema.parse({
        ...shared,
        productTypeId,
        optionGroupIds,
        variants: [first],
      });
      return postJson(products, productSchema, { token, body });
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [products] });
      window.location.hash = ROUTES.products;
    },
  });
  async function submit(attributes: Attributes) {
    const valid = await form.trigger();
    const ready = product !== undefined || (await variant.trigger());
    if (valid && ready) {
      save.mutate(attributes);
    }
  }
  return { form, variant, save, submit };
}
export function ProductForm(props: Props): ReactNode {
  const { product, definitions } = props;
  const { form, variant, save, submit } = useProduct(props);
  const { watch } = form;
  const selected = definitions.find((d) => d.id === watch('productTypeId'));
  if (!selected) {
    return <p>{t('noTypes')}</p>;
  }
  const duplicate = !product && conflict(save.error);
  return (
    <AttributesForm
      key={selected.id}
      definitions={selected.attributes}
      initialValues={product?.attributes ?? {}}
      submitting={save.isPending}
      onSubmit={(attrs) => {
        void submit(attrs);
      }}
    >
      <ProductDetails {...{ props, form, variant }} />
      {product ? (
        <FormDropdown
          control={form.control}
          name="status"
          label={t('status')}
          options={[product.status, ...PRODUCT_STATUS_TRANSITIONS[product.status]].map((s) => ({
            value: s,
            label: t(s),
          }))}
        />
      ) : null}
      {!product ? <FirstVariant {...{ props, form, variant, duplicate }} /> : null}
      {save.isError && !duplicate ? <p role="alert">{t('saveFailed')}</p> : null}
    </AttributesForm>
  );
}
