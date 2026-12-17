import type { Product, ProductStatus } from '@shopflow/contracts';
import { Badge, Table, type TableColumn, type Tone } from '@shopflow/ui';
import { formatMoney } from '@shopflow/utils';
import { type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import styles from './admin.module.css';
import legacy from './catalog.module.css';
import { EMPTY_PRODUCTS_ART } from './data';

const STATUS_TONES: Record<ProductStatus, Tone> = {
  draft: 'neutral',
  active: 'success',
  discontinued: 'warning',
};

function price({ variants }: Product): string {
  const prices = variants.map((v) => v.basePrice);
  if (!prices.length) {
    return t('catalog.emptyPrice');
  }
  const min = formatMoney(Math.min(...prices));
  const max = formatMoney(Math.max(...prices));
  return min === max ? min : t('range').replace('{min}', min).replace('{max}', max);
}

function columns(manage: boolean): TableColumn<Product>[] {
  return [
    {
      key: 'image',
      label: t('catalog.image'),
      render: (row) =>
        row.imageUrl ? (
          <img src={row.imageUrl} alt="" className={styles.thumb} loading="lazy" />
        ) : null,
    },
    {
      key: 'name',
      label: t('name'),
      render: (row) => (manage ? <a href={ROUTES.edit(row.id)}>{row.name}</a> : row.name),
    },
    {
      key: 'status',
      label: t('status'),
      render: (row) => <Badge tone={STATUS_TONES[row.status]}>{t(row.status)}</Badge>,
    },
    { key: 'price', label: t('price'), align: 'right', render: price },
  ];
}

function EmptyProducts(): ReactNode {
  return (
    <div className={legacy.empty}>
      <img src={EMPTY_PRODUCTS_ART} alt="" className={legacy.emptyArt} />
      <p>{t('empty')}</p>
    </div>
  );
}

type Props = { rows: Product[]; manage: boolean; loading: boolean };

export function ProductTable({ rows, manage, loading }: Props): ReactNode {
  if (!loading && rows.length === 0) {
    return <EmptyProducts />;
  }
  return (
    <Table
      columns={columns(manage)}
      rows={rows}
      loading={loading}
      label={t('products')}
      emptyState={{ title: t('empty') }}
    />
  );
}
