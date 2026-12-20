import { priceSkuQuerySchema, priceSkuResultSchema, type PriceLine } from '@shopflow/contracts';
import { Modal, Textarea } from '@shopflow/ui';
import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { postJson } from '@/lib/api-client';

import { PriceDialogActions } from './PriceDialogActions';
import { PriceLoadState } from './PriceLoadState';
import styles from './price-books.module.css';
import { checkPaste, parsePaste, type PasteResult } from './price-paste';
import { PRICE_BOOKS } from './price-queries';

type Props = { token: string; close: () => void; onApply: (lines: PriceLine[]) => void };
const DESCRIPTION_ROWS = 5;

function usePasteCheck(token: string): UseMutationResult<PasteResult, Error, string> {
  return useMutation({
    mutationFn: async (input: string) => {
      const parsed = parsePaste(input);
      const body = priceSkuQuerySchema.safeParse({ skus: parsed.skus });
      const result = body.success
        ? await postJson(`${PRICE_BOOKS}/resolve-skus`, priceSkuResultSchema, {
            token,
            body: body.data,
          })
        : { items: [], missing: [] };
      return checkPaste(parsed, result);
    },
  });
}
function feedback(check: ReturnType<typeof usePasteCheck>): ReactNode {
  if (check.isError) {
    return <PriceLoadState error="prices.pasteError" />;
  }
  if (!check.data) {
    return null;
  }
  const { errors, lines } = check.data;
  return (
    <>
      <div role="status">
        {errors.length
          ? t('prices.pasteInvalid')
          : tf('prices.pasteValid', { count: lines.length })}
      </div>
      {errors.length > 0 && (
        <ul className={styles.scroll}>
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </>
  );
}
export function PricePasteDialog({ token, close, onApply }: Props): ReactNode {
  const [text, setText] = useState('');
  const check = usePasteCheck(token);
  const { errors = [], lines = [] } = check.data ?? {};
  return (
    <Modal
      open
      size="lg"
      title={t('prices.paste')}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <PriceDialogActions
          close={close}
          secondary={{
            label: t('prices.check'),
            disabled: check.isPending,
            click: () => {
              check.mutate(text);
            },
          }}
          primary={{
            label: t('prices.apply'),
            disabled: errors.length > 0 || !lines.length || check.isPending,
            click: () => {
              onApply(lines);
            },
          }}
        />
      }
    >
      <div className={styles.fields}>
        <Textarea
          label={t('prices.pasteLabel')}
          value={text}
          rows={DESCRIPTION_ROWS}
          hint={t('prices.pasteHelp')}
          placeholder={t('prices.pastePlaceholder')}
          disabled={check.isPending}
          error={errors.length ? t('prices.pasteInvalid') : undefined}
          onChange={(event) => {
            setText(event.currentTarget.value);
            check.reset();
          }}
        />
        {feedback(check)}
      </div>
    </Modal>
  );
}
