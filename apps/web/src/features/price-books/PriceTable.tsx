import type { ReactNode } from 'react';

import { t, type MessageKey } from '@/i18n';

import styles from './price-books.module.css';

type Column = { label: MessageKey; number?: boolean };
type Props = {
  label: MessageKey;
  columns: readonly Column[];
  leading?: ReactNode;
  children: ReactNode;
};

export function PriceTable({ label, columns, leading, children }: Props): ReactNode {
  return (
    <div className={styles.table} role="region" aria-label={t(label)} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {leading && <th scope="col">{leading}</th>}
            {columns.map(({ label: column, number }) => (
              <th key={column} scope="col" className={number ? styles.num : undefined}>
                {t(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
