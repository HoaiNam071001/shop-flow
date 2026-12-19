import type { ProductType } from '@shopflow/contracts';
import { Badge, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { ProductTypeNameCell } from './ProductTypeNameCell';
import { BEHAVIORS } from './behavior-definitions';
import styles from './product-types.module.css';

type Props = {
  rows: ProductType[];
  loading: boolean;
  emptyTitle: string;
  onOpen: (row: ProductType) => void;
};

function attributeSummary({ attributes }: ProductType): ReactNode {
  const labels = attributes.filter(({ deprecated }) => !deprecated).map(({ label }) => label);
  return labels.length ? (
    <>
      {labels.join(', ')}
      <span className={styles.attributeCount}>
        {tf('productTypes.attributeSummary', { count: labels.length })}
      </span>
    </>
  ) : (
    t('productTypes.none')
  );
}

function columns(onOpen: Props['onOpen']): TableColumn<ProductType>[] {
  return [
    {
      key: 'name',
      label: t('productTypes.type'),
      render: (type) => <ProductTypeNameCell type={type} onOpen={onOpen} />,
    },
    {
      key: 'attributes',
      label: t('productTypes.attributes'),
      render: attributeSummary,
    },
    {
      key: 'behaviors',
      label: t('productTypes.behaviors'),
      render: ({ behaviors }) => {
        const enabled = BEHAVIORS.filter(({ key }) => behaviors[key] === true);
        return enabled.length ? (
          <div className={styles.line}>
            {enabled.map(({ key, label }) => (
              <Badge key={key} tone="info">
                {t(label)}
              </Badge>
            ))}
          </div>
        ) : (
          t('productTypes.noBehaviors')
        );
      },
    },
    {
      key: 'status',
      label: t('productTypes.status'),
      render: ({ isActive }) => (
        <Badge tone={isActive ? 'success' : 'neutral'}>
          {t(isActive ? 'productTypes.active' : 'productTypes.off')}
        </Badge>
      ),
    },
  ];
}

export function ProductTypeTable({ rows, loading, emptyTitle, onOpen }: Props): ReactNode {
  return (
    <Table
      label={t('nav.productTypes')}
      columns={columns(onOpen)}
      rows={rows}
      loading={loading}
      emptyState={{ icon: 'box', title: emptyTitle }}
      sort={null}
    />
  );
}
