import { zodResolver } from '@hookform/resolvers/zod';
import { cancelOrderSchema, updateOrderItemSchema, type OrderItem } from '@shopflow/contracts';
import { Modal, Button } from '@shopflow/ui';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { t } from '@/i18n';

import type { Controls } from './Sales';
type Props = { controls: Controls; item?: OrderItem; close: () => void };
export function TextDialog({
  controls: { busy, submit, order, error },
  item,
  close,
}: Props): ReactNode {
  const schema = z.object({
    value: item
      ? updateOrderItemSchema.shape.note.unwrap().unwrap()
      : cancelOrderSchema.shape.reason,
  });
  const form = useForm<{ value: string }>({
    resolver: zodResolver(schema),
    defaultValues: { value: item?.note ?? '' },
  });
  const title = t(item ? 'note' : 'reason');
  const save = form.handleSubmit(({ value }) => {
    if (busy) {
      return;
    }
    submit(
      item
        ? { edit: item.id, values: { version: order.version, note: value === '' ? null : value } }
        : { reason: value },
      close,
    );
  });
  return (
    <Modal open title={title} closeLabel={t('close')} onClose={close}>
      <form
        className="pos"
        onSubmit={(e) => {
          void save(e);
        }}
      >
        <label>
          {title}
          <input {...form.register('value')} />
        </label>
        {form.formState.errors.value && <p role="alert">{t('invalid')}</p>}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>
          {t(item ? 'saveChanges' : 'cancelOrder')}
        </Button>
      </form>
    </Modal>
  );
}
