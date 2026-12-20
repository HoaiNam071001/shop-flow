import { zodResolver } from '@hookform/resolvers/zod';
import type { PriceLine } from '@shopflow/contracts';
import { Modal, TextField } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

import { FormDropdown } from '@/components/FormDropdown';
import { t, tf, type MessageKey } from '@/i18n';

import { PriceBulkPreview } from './PriceBulkPreview';
import { PriceDialogActions } from './PriceDialogActions';
import styles from './price-books.module.css';
import {
  BULK_VALUE_MAX_LENGTH,
  bulkForm,
  previewBulk,
  type BulkFields,
  type BulkRow,
} from './price-bulk';
import type { DraftLine } from './price-lines';

type Props = { lines: DraftLine[]; close: () => void; onApply: (lines: PriceLine[]) => void };
const FORM = 'price-bulk-form';
const labels: Record<BulkFields['method'], MessageKey> = {
  decrease: 'prices.decreaseValue',
  increase: 'prices.increaseValue',
  fixed: 'prices.fixedValue',
};
const methods = bulkForm.shape.method.options.map((value) => ({
  value,
  label: t(`prices.${value}`),
}));
const rounds = bulkForm.shape.round.options.map((value) => ({
  value,
  label: t(`prices.${value}`),
}));

function bulkFields(
  form: UseFormReturn<BulkFields>,
  method: BulkFields['method'],
  clear: () => void,
): ReactNode {
  return (
    <div className={styles.grid}>
      <FormDropdown
        control={form.control}
        name="method"
        label={t('prices.method')}
        options={methods}
        onValueChange={clear}
      />
      <TextField
        label={t(labels[method])}
        inputMode={method === 'fixed' ? 'numeric' : 'decimal'}
        maxLength={BULK_VALUE_MAX_LENGTH}
        error={form.formState.errors.value?.message}
        {...form.register('value')}
      />
      <FormDropdown
        control={form.control}
        name="round"
        label={t('prices.round')}
        options={rounds}
        onValueChange={clear}
      />
    </div>
  );
}

type BulkPreviewState = {
  form: UseFormReturn<BulkFields>;
  method: BulkFields['method'];
  clear: () => void;
  preview: BulkRow[];
  submit: ReturnType<UseFormReturn<BulkFields>['handleSubmit']>;
};

function useBulkPreview(lines: DraftLine[]): BulkPreviewState {
  const [preview, setPreview] = useState<BulkRow[]>([]);
  const form = useForm<BulkFields>({
    resolver: zodResolver(bulkForm),
    defaultValues: { method: 'decrease', round: 'thousand', value: '' },
  });
  const method = useWatch({ control: form.control, name: 'method' });
  function clear(): void {
    setPreview([]);
    form.clearErrors();
  }
  const submit = form.handleSubmit((fields) => {
    const result = previewBulk(fields, lines);
    if ('error' in result) {
      form.setError('value', { message: t(result.error) }, { shouldFocus: true });
    } else {
      setPreview(result.rows);
    }
  });
  return { form, method, clear, preview, submit };
}

export function PriceBulkDialog({ lines, close, onApply }: Props): ReactNode {
  const { form, method, clear, preview, submit } = useBulkPreview(lines);
  return (
    <Modal
      open
      size="lg"
      title={t('prices.bulk')}
      description={tf('prices.bulkCount', { count: lines.length })}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <PriceDialogActions
          close={close}
          secondary={{ label: t('prices.preview'), form: FORM }}
          primary={{
            label: t('prices.apply'),
            disabled: !preview.length,
            click: () => {
              onApply(preview.map(({ line }) => line));
            },
          }}
        />
      }
    >
      <form
        id={FORM}
        className={styles.fields}
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
        onChange={clear}
      >
        {bulkFields(form, method, clear)}
        <p className={styles.hint}>{t('prices.bulkHelp')}</p>
        {preview.length > 0 && <PriceBulkPreview rows={preview} />}
      </form>
    </Modal>
  );
}
