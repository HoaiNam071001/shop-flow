import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { PriceLineTable } from './PriceLineTable';
import styles from './price-books.module.css';
import type { LinesState } from './use-price-lines';

export type PriceLineDialog = 'pick' | 'paste' | 'bulk';
type Props = {
  state: LinesState;
  readonly: boolean;
  disabled: boolean;
  open: (dialog: PriceLineDialog) => void;
  failedLine?: string;
};
function selectedLines(count: number, disabled: boolean, open: Props['open']): ReactNode {
  return (
    <div className={cx(styles.heading, styles.selection)}>
      <span role="status">{tf('prices.selected', { count })}</span>
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          open('bulk');
        }}
      >
        {t('prices.bulk')}
      </Button>
    </div>
  );
}
function lineActions(disabled: boolean, open: Props['open']): ReactNode {
  return (
    <div className={styles.actions}>
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          open('paste');
        }}
      >
        {t('prices.paste')}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          open('pick');
        }}
      >
        {t('prices.pick')}
      </Button>
    </div>
  );
}
export function PriceLineSection({
  state,
  readonly,
  disabled,
  open,
  failedLine,
}: Props): ReactNode {
  const count = state.selected.length;
  return (
    <section className={styles.surface} aria-labelledby="price-lines">
      <div className={styles.heading}>
        <div>
          <h2 id="price-lines">{t('prices.lines')}</h2>
          <p role="status" className={styles.hint}>
            {tf('prices.linesCount', { count: state.lines.length })}
          </p>
        </div>
        {!readonly && lineActions(disabled, open)}
      </div>
      {!readonly && count > 0 && selectedLines(count, disabled, open)}
      {state.lines.length ? (
        <PriceLineTable
          state={state}
          disabled={disabled}
          readOnly={readonly}
          failedLine={failedLine}
        />
      ) : (
        <p className={styles.empty} role="status">
          {t('prices.linesEmpty')}
        </p>
      )}
    </section>
  );
}
