import { Button } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { PriceLineInput } from './PriceLineInput';
import styles from './price-books.module.css';
import { parsePrice, type DraftLine } from './price-lines';
import type { LinesState } from './use-price-lines';

type Props = {
  line: DraftLine;
  state: LinesState;
  selection: ReactNode;
  disabled: boolean;
  readOnly: boolean;
  saveError: boolean;
};
const deltaFormat = new Intl.NumberFormat('vi-VN', {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

function deltaFor(value: number | null, basePrice: number): { label: string; className?: string } {
  if (value === null || basePrice === 0) {
    return { label: t('prices.noDelta') };
  }
  const difference = value - basePrice;
  const label = deltaFormat.format(difference / basePrice);
  if (difference === 0) {
    return { label };
  }
  return { label, className: difference > 0 ? styles.up : styles.down };
}

export function PriceLineRow({
  line,
  state,
  selection,
  disabled,
  readOnly,
  saveError,
}: Props): ReactNode {
  const { variantId, sku, optionLabel, productName, basePrice, value } = line;
  const price = parsePrice(value);
  const delta = deltaFor(price, basePrice);
  return (
    <tr>
      {!readOnly && <td>{selection}</td>}
      <th scope="row">
        {productName}
        <small className={cx(styles.hint, styles.sub)}>
          {optionLabel ? tf('prices.lineLabel', { sku, option: optionLabel }) : sku}
        </small>
      </th>
      <td className={cx(styles.num, styles.money)}>{formatMoney(basePrice)}</td>
      <PriceLineInput line={line} disabled={disabled} saveError={saveError} update={state.update} />
      <td className={cx(styles.num, delta.className)}>{delta.label}</td>
      {!readOnly && (
        <td>
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled}
            aria-label={tf('prices.removeLine', { sku })}
            onClick={() => {
              state.remove(variantId);
            }}
          >
            {t('prices.remove')}
          </Button>
        </td>
      )}
    </tr>
  );
}
