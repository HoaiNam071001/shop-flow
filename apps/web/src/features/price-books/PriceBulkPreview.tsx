import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import type { MessageKey } from '@/i18n';
import { cx } from '@/lib/cx';

import { PriceTable } from './PriceTable';
import styles from './price-books.module.css';
import type { BulkRow } from './price-bulk';

const columns = [
  { label: 'prices.sku' },
  { label: 'prices.currentPrice', number: true },
  { label: 'prices.newPrice', number: true },
] satisfies { label: MessageKey; number?: boolean }[];

export function PriceBulkPreview({ rows }: { rows: BulkRow[] }): ReactNode {
  const money = cx(styles.money, styles.num);
  return (
    <PriceTable label="prices.previewRegion" columns={columns}>
      {rows.map(({ line, current }) => (
        <tr key={line.variantId}>
          <th scope="row">{line.sku}</th>
          <td className={money}>{formatMoney(current)}</td>
          <td className={money}>{formatMoney(line.price)}</td>
        </tr>
      ))}
    </PriceTable>
  );
}
