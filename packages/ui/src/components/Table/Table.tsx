import type { HTMLAttributes, ReactNode } from 'react';

import { EmptyState, type EmptyStateProps } from '@/components/EmptyState/EmptyState';
import { Icon } from '@/components/Icon/Icon';
import { Skeleton } from '@/components/Skeleton/Skeleton';

import { cellValue, type TableColumn, type TableSort, useTableSort } from './useTableSort';

export type { TableColumn, TableSort };

type Row = { id: string | number; selected?: boolean };
export type TableProps<T extends object = Record<string, unknown>> = {
  columns: readonly TableColumn<T>[];
  rows: readonly (T & Row)[];
  caption?: string;
  /** Names the scroll region; defaults to the caption. Without a name the wrapper is not focusable. */
  label?: string;
  loading?: boolean;
  emptyState: EmptyStateProps;
  /** Omit to sort locally. For server-side sorting pass the current order or null. */
  sort?: TableSort | null;
  onSort?: (sort: TableSort) => void;
  getRowProps?: (row: T & Row) => HTMLAttributes<HTMLTableRowElement>;
};

function fallback<T extends object>({ columns, loading, emptyState }: TableProps<T>): ReactNode {
  if (loading) {
    return (
      <tr>
        {columns.map(({ key }) => (
          <td key={key}>
            <Skeleton />
          </td>
        ))}
      </tr>
    );
  }
  return (
    <tr>
      <td colSpan={columns.length}>
        <EmptyState {...emptyState} />
      </td>
    </tr>
  );
}

function renderRow<T extends object>(
  row: T & Row,
  { columns, getRowProps }: TableProps<T>,
): ReactNode {
  return (
    <tr {...getRowProps?.(row)} key={row.id} aria-selected={row.selected}>
      {columns.map(({ key, align, render }) => (
        <td key={key} data-align={align}>
          {render ? render(row) : cellValue(row, key)}
        </td>
      ))}
    </tr>
  );
}

export function Table<T extends object>(props: TableProps<T>): ReactNode {
  const { columns, caption, loading, label } = props;
  const name = label ?? caption;
  const { sort, toggle, rows } = useTableSort<T & Row>(props);
  function header(column: TableColumn<T>): ReactNode {
    const direction = sort?.key === column.key ? sort.direction : undefined;
    return (
      <th
        key={column.key}
        scope="col"
        data-align={column.align}
        style={{ width: column.width }}
        aria-sort={column.sortable ? (direction ?? 'none') : undefined}
      >
        {column.sortable ? (
          <button
            type="button"
            onClick={() => {
              toggle(column.key);
            }}
          >
            {column.label}
            <Icon name="chevron-down" />
          </button>
        ) : (
          column.label
        )}
      </th>
    );
  }
  return (
    <div
      className="sf-tablewrap"
      role={name ? 'region' : undefined}
      aria-label={name}
      tabIndex={name ? 0 : undefined}
    >
      <table className="sf-table" aria-busy={loading} aria-label={caption ? undefined : name}>
        {caption ? <caption className="sf-hint">{caption}</caption> : null}
        <thead>
          <tr>{columns.map(header)}</tr>
        </thead>
        <tbody>
          {rows.length > 0 ? rows.map((row) => renderRow<T>(row, props)) : fallback(props)}
        </tbody>
      </table>
    </div>
  );
}
