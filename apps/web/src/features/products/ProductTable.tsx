import {
  imageUrlSchema,
  type Branch,
  type Category,
  type Product,
  type ProductType,
} from '@shopflow/contracts';
import {
  Badge,
  Button,
  Icon,
  MoneyDisplay,
  Table,
  type TableColumn,
  type Tone,
} from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, tf } from '@/i18n';

import { mayEditScope, type ProductAccess } from './product-access';
import buttonStyles from './product-buttons.module.css';
import { productStatusLabel } from './product-lookups';
import styles from './products.module.css';
import { scopeLabel } from './scope-labels';

type Props = {
  rows: Product[];
  references: { types: ProductType[]; categories: Category[]; branches: Branch[] };
  access: ProductAccess;
  onScope: (row: Product) => void;
  onStatus: (row: Product) => void;
  pending: boolean;
};

const tones: Record<Product['status'], Tone> = {
  active: 'success',
  draft: 'warning',
  discontinued: 'neutral',
};

function nameCell(row: Product): ReactNode {
  const image = imageUrlSchema.safeParse(row.imageUrl).data;
  return (
    <div className={styles.productName}>
      <span className={styles.thumbnail}>
        {image ? <img src={image} alt="" loading="lazy" /> : <Icon name="box" />}
      </span>
      <span className={styles.productCopy}>
        <a href={ROUTES.edit(row.id)}>{row.name}</a>
        <small>{row.variants[0]?.sku ?? t('products.dash')}</small>
      </span>
    </div>
  );
}

function scopeCell(row: Product, { references, access, onScope, pending }: Props): ReactNode {
  const { title, sub } = scopeLabel(row.scope, references.branches);
  const summary = (
    <>
      <span>{title}</span>
      {sub ? <small>{sub}</small> : null}
    </>
  );
  return mayEditScope(access, row.scope) ? (
    <button
      type="button"
      className={styles.scopeCell}
      aria-label={tf('products.scopeEdit', { name: row.name })}
      aria-description={[title, sub].filter(Boolean).join('. ')}
      disabled={pending}
      onClick={() => {
        onScope(row);
      }}
    >
      {summary}
    </button>
  ) : (
    <span className={styles.scopeCell}>{summary}</span>
  );
}

function statusAction(row: Product, props: Props): ReactNode {
  if (!props.access.manage || row.status === 'draft') {
    return null;
  }
  const stop = row.status === 'active';
  return (
    <Button
      size="sm"
      className={buttonStyles.button}
      variant="secondary"
      disabled={props.pending}
      aria-label={tf(stop ? 'products.stopName' : 'products.resumeName', { name: row.name })}
      onClick={() => {
        props.onStatus(row);
      }}
    >
      {t(stop ? 'products.stop' : 'products.resume')}
    </Button>
  );
}

function columns(props: Props): TableColumn<Product>[] {
  const { references } = props;
  return [
    { key: 'name', label: t('products.product'), render: nameCell },
    {
      key: 'type',
      label: t('products.kind'),
      render: (row) =>
        references.types.find(({ id }) => id === row.productTypeId)?.name ?? t('products.dash'),
    },
    {
      key: 'category',
      label: t('products.category'),
      render: (row) =>
        references.categories.find(({ id }) => id === row.categoryId)?.name ?? t('products.dash'),
    },
    {
      key: 'price',
      label: t('products.price'),
      align: 'right',
      render: (row) =>
        row.variants[0] ? (
          <MoneyDisplay size="sm" value={row.variants[0].basePrice} />
        ) : (
          t('products.dash')
        ),
    },
    {
      key: 'status',
      label: t('status'),
      render: (row) => <Badge tone={tones[row.status]}>{productStatusLabel(row.status)}</Badge>,
    },
    { key: 'scope', label: t('products.scope'), render: (row) => scopeCell(row, props) },
    ...(props.access.manage
      ? [
          {
            key: 'actions',
            label: <span className="sf-visually-hidden">{t('products.actions')}</span>,
            align: 'right' as const,
            render: (row: Product) => statusAction(row, props),
          },
        ]
      : []),
  ];
}

export function ProductTable(props: Props): ReactNode {
  return (
    <div className={styles.productTable}>
      <Table
        label={t('products')}
        rows={props.rows}
        columns={columns(props)}
        emptyState={{ title: t('products.empty') }}
        getRowProps={(row) => ({
          className: row.status === 'discontinued' ? styles.mutedRow : undefined,
          onClick: (event) => {
            if (event.target instanceof Element && !event.target.closest('a, button')) {
              window.location.hash = ROUTES.edit(row.id);
            }
          },
        })}
      />
    </div>
  );
}
