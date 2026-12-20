import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import styles from './price-books.module.css';
import { parsePrice, type DraftLine } from './price-lines';

type Props = {
  line: DraftLine;
  disabled: boolean;
  saveError: boolean;
  update: (id: string, value: string) => void;
};
export const priceInputId = (variantId: string): string => `price-line-${variantId}`;

export function PriceLineInput({ line, disabled, saveError, update }: Props): ReactNode {
  const { variantId, sku, value } = line;
  const id = priceInputId(variantId);
  const price = parsePrice(value);
  const invalid = price === null || saveError;
  const error = price === null ? 'prices.priceError' : 'prices.lineSaveError';
  return (
    <td className={cx(styles.num, styles.priceCell)}>
      <label className={styles.srOnly} htmlFor={id}>
        {tf('prices.priceLabel', { sku })}
      </label>
      <input
        id={id}
        className={cx('sf-control sf-input', invalid && styles.invalidPrice)}
        inputMode="numeric"
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => {
          update(variantId, event.currentTarget.value);
        }}
        onBlur={() => {
          if (price !== null) {
            update(variantId, price.toLocaleString('vi-VN'));
          }
        }}
      />
      {invalid && (
        <small id={`${id}-error`} className="sf-error">
          {t(error)}
        </small>
      )}
    </td>
  );
}
