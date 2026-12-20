import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import styles from './price-books.module.css';
import type { usePriceEditor } from './use-price-editor';

export const PRICE_BOOK_FORM = 'price-book-form';
type Props = { state: ReturnType<typeof usePriceEditor> };

export function PriceEditorActions({ state }: Props): ReactNode {
  const { dirty, busy, writable, leave } = state;
  return (
    <div className={styles.actions}>
      {dirty && (
        <span className={styles.dirty} role="status">
          {t('prices.dirty')}
        </span>
      )}
      <Button
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => {
          leave.request(ROUTES.priceBooks);
        }}
      >
        {t('prices.back')}
      </Button>
      <Button
        size="sm"
        variant="primary"
        type="submit"
        form={PRICE_BOOK_FORM}
        disabled={!writable || busy}
      >
        {t(busy ? 'prices.saving' : 'prices.save')}
      </Button>
    </div>
  );
}
