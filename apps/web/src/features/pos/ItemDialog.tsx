import { zodResolver } from '@hookform/resolvers/zod';
import {
  addOrderItemSchema,
  validateModifierSelection,
  type AddOrderItem,
  type ModifierGroup,
} from '@shopflow/contracts';
import { Modal, Button } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t } from '@/i18n';

import { Choices } from './Choices';
import type { TileProps } from './Tile';
import { price } from './data';
type Props = TileProps & { close: () => void };
const schema = addOrderItemSchema.extend({
  modifierIds: addOrderItemSchema.shape.modifierIds.removeDefault(),
  note: addOrderItemSchema.shape.note.removeDefault(),
});
function extra(groups: ModifierGroup[], ids: string[]) {
  return groups
    .flatMap((g) => g.modifiers)
    .reduce((sum, m) => (ids.includes(m.id) ? sum + m.priceDelta : sum), 0);
}
function useItem({ access, product, data, controls, close }: Props) {
  const groups = data.groups.filter((g) => g.isActive && product.modifierGroupIds.includes(g.id));
  const form = useForm<AddOrderItem>({
    resolver: zodResolver(schema),
    defaultValues: {
      version: controls.order.version,
      variantId: product.variants[0]?.id,
      quantity: 1,
      modifierIds: [],
      note: null,
    },
  });
  const [variantId, quantity, modifierIds] = useWatch({
    control: form.control,
    name: ['variantId', 'quantity', 'modifierIds'],
  });
  const query = useQuery(price(access, controls.order.branchId, variantId));
  const invalid = validateModifierSelection(groups, modifierIds) !== null;
  const total = ((query.data?.price ?? 0) + extra(groups, modifierIds)) * quantity;
  const disabled = invalid || controls.busy || !query.data;
  const save = form.handleSubmit((add) => {
    if (!disabled) {
      controls.submit({ add: { ...add, note: add.note === '' ? null : add.note } }, close);
    }
  });
  return { groups, form, total, disabled, save, query, modifierIds };
}
export function ItemDialog(props: Props): ReactNode {
  const { product, data, close, controls } = props;
  const { groups, form, total, disabled, save, query, modifierIds } = useItem(props);
  const { register } = form;
  const fallback = query.isError ? t('catalog.emptyPrice') : t('loading');
  return (
    <Modal open title={product.name} closeLabel={t('close')} onClose={close}>
      <form
        className="pos"
        onSubmit={(e) => {
          void save(e);
        }}
      >
        {(product.optionGroupIds.length > 0 || product.variants.length > 1) && (
          <FormDropdown
            control={form.control}
            name="variantId"
            label={t('variants')}
            options={product.variants.map((v) => ({
              value: v.id,
              label:
                data.options
                  .flatMap((g) =>
                    g.values.filter((o) => v.optionValues[g.id] === o.id).map((o) => o.label),
                  )
                  .join(' · ') || v.sku,
            }))}
          />
        )}
        {groups.map((group) => (
          <Choices key={group.id} {...{ group, form, modifierIds }} />
        ))}
        <label>
          {t('qty')}
          <input type="number" {...register('quantity', { valueAsNumber: true })} />
        </label>
        <label>
          {t('note')}
          <input {...register('note')} />
        </label>
        {Object.keys(form.formState.errors).length > 0 && <p role="alert">{t('invalid')}</p>}
        {controls.error && <p role="alert">{controls.error}</p>}
        <Button variant="primary" type="submit" disabled={disabled}>
          {t('insert')} ·{' '}
          {query.data && Number.isSafeInteger(total) && total >= 0 ? formatMoney(total) : fallback}
        </Button>
      </form>
    </Modal>
  );
}
