import type { Product } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import { type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import styles from './catalog.module.css';
import { EMPTY_PRODUCTS_ART } from './data';
function price({ variants }: Product) {
  const prices = variants.map((v) => v.basePrice);
  if (!prices.length) {
    return t('catalog.emptyPrice');
  }
  const min = formatMoney(Math.min(...prices));
  const max = formatMoney(Math.max(...prices));
  return min === max ? min : t('range').replace('{min}', min).replace('{max}', max);
}
export function ProductTable({ rows, manage }: { rows: Product[]; manage: boolean }): ReactNode {
  if (!rows.length) {
    return (
      <div className={styles.empty}>
        <img src={EMPTY_PRODUCTS_ART} alt="" className={styles.emptyArt} />
        <p>{t('empty')}</p>
      </div>
    );
  }
  return (
    <table>
      <thead>
        <tr>
          <th>
            <span className={styles.visuallyHidden}>{t('catalog.image')}</span>
          </th>
          <th>{t('name')}</th>
          <th>{t('status')}</th>
          <th>{t('price')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>
              {row.imageUrl ? (
                <img src={row.imageUrl} alt="" className={styles.thumb} loading="lazy" />
              ) : null}
            </td>
            <td>{manage ? <a href={ROUTES.edit(row.id)}>{row.name}</a> : row.name}</td>
            <td>
              <Badge tone="warning">{t(row.status)}</Badge>
            </td>
            <td>{price(row)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
