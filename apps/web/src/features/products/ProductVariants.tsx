import { VARIANTS_PER_PRODUCT_MAX, type OptionGroup } from '@shopflow/contracts';
import { Badge, Button, MoneyDisplay, Table, type TableColumn } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

import { SettingsLink } from '@/components/SettingsLink';
import { t, tf } from '@/i18n';

import { ProductVariantDialog } from './ProductVariantDialog';
import { draftVariantSchema, emptyVariant, type DraftVariant } from './product-form';
import { productLinks } from './product-links';
import styles from './products.module.css';

type Props = {
  rows: DraftVariant[];
  saved: DraftVariant[];
  groups: OptionGroup[];
  canEdit: boolean;
  hasOptions: boolean;
  hasError: boolean;
  onChange: (rows: DraftVariant[]) => void;
};

type Row = DraftVariant & { id: string };

function combination(row: DraftVariant, groups: OptionGroup[]): string {
  if (!groups.length) {
    return t('products.variantNoOptions');
  }
  return new Intl.ListFormat('vi', { style: 'short' }).format(
    groups.map(
      (group) =>
        group.values.find(({ id }) => id === row.optionValues[group.id])?.label ??
        t('products.dash'),
    ),
  );
}

function editColumn(open: (row: DraftVariant) => void): TableColumn<Row> {
  return {
    key: 'actions',
    label: t('products.actions'),
    render: (row: Row) => (
      <Button
        size="sm"
        variant="ghost"
        aria-label={
          row.sku ? tf('products.editVariantName', { sku: row.sku }) : t('products.editVariant')
        }
        onClick={() => {
          open(row);
        }}
      >
        {t('products.editVariant')}
      </Button>
    ),
  };
}

function columns(
  groups: OptionGroup[],
  canEdit: boolean,
  open: (row: DraftVariant) => void,
): TableColumn<Row>[] {
  return [
    { key: 'sku', label: t('sku'), render: ({ sku }) => sku || t('products.dash') },
    {
      key: 'barcode',
      label: t('products.barcode'),
      render: ({ barcode }) => barcode || t('products.dash'),
    },
    {
      key: 'basePrice',
      label: t('products.price'),
      align: 'right',
      render: ({ basePrice }) => {
        const price = draftVariantSchema.shape.basePrice.safeParse(basePrice);
        return price.success ? <MoneyDisplay value={price.data} /> : t('products.dash');
      },
    },
    {
      key: 'combination',
      label: t('products.variants'),
      render: (row) => combination(row, groups),
    },
    {
      key: 'isActive',
      label: t('status'),
      render: ({ isActive }) => (
        <Badge tone={isActive ? 'success' : 'neutral'}>
          {t(isActive ? 'products.variantActive' : 'products.variantInactive')}
        </Badge>
      ),
    },
    ...(canEdit ? [editColumn(open)] : []),
  ];
}

function variantHeader(
  canEdit: boolean,
  single: boolean,
  atLimit: boolean,
  add: () => void,
): ReactNode {
  return (
    <div className={styles.toolbar}>
      <div className={styles.spacer}>
        <h2>{t('products.variants')}</h2>
        <small>{t(single ? 'products.singleVariant' : 'products.variantHelp')}</small>
      </div>
      {canEdit ? (
        <Button size="sm" variant="secondary" disabled={atLimit} onClick={add}>
          {t('products.addVariant')}
        </Button>
      ) : null}
    </div>
  );
}

function variantDialog(
  { rows, groups, saved, onChange }: Props,
  editing: DraftVariant,
  close: () => void,
): ReactNode {
  const adding = !rows.some(({ key }) => key === editing.key);
  return (
    <ProductVariantDialog
      value={editing}
      saved={saved.find(({ key }) => key === editing.key)}
      adding={adding}
      peers={rows.filter(({ key }) => key !== editing.key)}
      groups={groups}
      onClose={close}
      onApply={(value) => {
        onChange(
          adding ? [...rows, value] : rows.map((row) => (row.key === value.key ? value : row)),
        );
        close();
      }}
    />
  );
}

export function ProductVariants(props: Props): ReactNode {
  const { rows, groups, canEdit, hasError, hasOptions } = props;
  const [editing, setEditing] = useState<DraftVariant>();
  const single = !hasOptions || groups.length === 0;
  const max = single ? 1 : VARIANTS_PER_PRODUCT_MAX;
  return (
    <section className={styles.surface}>
      {variantHeader(canEdit, single, rows.length >= max, () => {
        setEditing(emptyVariant(crypto.randomUUID()));
      })}
      <Table
        rows={rows.map((row) => ({ ...row, id: row.key }))}
        label={t('products.variants')}
        emptyState={{ title: t('products.variantCheck') }}
        columns={columns(groups, canEdit, setEditing)}
      />
      {hasError ? (
        <p className="sf-error" role="alert">
          {t('products.variantCheck')}
        </p>
      ) : null}
      <div className={styles.toolbar}>
        <span>{t('products.prices')}</span>
        <SettingsLink link={productLinks.prices} />
      </div>
      {editing
        ? variantDialog(props, editing, () => {
            setEditing(undefined);
          })
        : null}
    </section>
  );
}
