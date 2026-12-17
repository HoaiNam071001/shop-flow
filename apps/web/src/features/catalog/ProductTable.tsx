import type { Product } from '@shopflow/contracts';
import { Badge } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import { type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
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
    return <p>{t('empty')}</p>;
  }
  return (
    <table>
      <thead>
        <tr>
          <th>{t('name')}</th>
          <th>{t('status')}</th>
          <th>{t('price')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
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
