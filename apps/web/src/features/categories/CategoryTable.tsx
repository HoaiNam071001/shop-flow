import { Badge, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { CategoryName } from './CategoryName';
import { CategoryOrder } from './CategoryOrder';
import styles from './categories.module.css';
import type { CategoryRow } from './category-tree';
import type { useCategoriesScreen } from './use-categories-screen';
import { useCategoryDrag } from './use-category-drag';

type Props = { state: ReturnType<typeof useCategoriesScreen>; manage: boolean };

function columns({ state, manage }: Props, draggable: boolean): TableColumn<CategoryRow>[] {
  return [
    {
      key: 'name',
      label: t('categories.category'),
      render: (row) => (
        <CategoryName
          row={row}
          filtered={state.view.filtered}
          busy={state.busy}
          onOpen={() => {
            state.setEditing({ row: row.category });
          }}
          onToggle={() => {
            state.view.toggle(row);
          }}
        />
      ),
    },
    { key: 'total', label: t('categories.products'), align: 'right', render: (row) => row.total },
    {
      key: 'status',
      label: t('categories.status'),
      render: ({ category }) => (
        <Badge tone={category.isActive ? 'success' : 'neutral'}>
          {t(category.isActive ? 'categories.active' : 'categories.off')}
        </Badge>
      ),
    },
    {
      key: 'order',
      label: (
        <>
          {t('categories.order')}{' '}
          {manage ? <span className={styles.hint}>{t('categories.orderHint')}</span> : null}
        </>
      ),
      render: (row) =>
        manage ? (
          <CategoryOrder row={row} state={state} draggable={draggable} />
        ) : (
          row.category.sort
        ),
    },
  ];
}

export function CategoryTable({ state, manage }: Props): ReactNode {
  const draggable = manage && !state.view.dragFiltered && !state.busy && !state.editing;
  const rowProps = useCategoryDrag(draggable, state.move);
  return (
    <Table
      label={t('categories.tree')}
      columns={columns({ state, manage }, draggable)}
      rows={state.view.rows}
      getRowProps={({ id }) => rowProps(id)}
      emptyState={{ title: t('categories.emptyReadOnly'), icon: 'layers' }}
      sort={null}
    />
  );
}
