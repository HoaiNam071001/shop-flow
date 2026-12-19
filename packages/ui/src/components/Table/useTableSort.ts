import { useState, type ReactNode, isValidElement } from 'react';

export type TableColumn<T> = {
  key: string;
  label: ReactNode;
  align?: 'left' | 'right';
  width?: number | string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  compare?: (left: T, right: T) => number;
};

export type TableSort = { key: string; direction: 'ascending' | 'descending' };

type SortOptions<T> = {
  columns: readonly TableColumn<T>[];
  rows: readonly T[];
  sort?: TableSort | null;
  onSort?: (sort: TableSort) => void;
};

function value(row: object, key: string): unknown {
  return Object.hasOwn(row, key) ? Reflect.get(row, key) : undefined;
}

export function cellValue(row: object, key: string): ReactNode {
  const content = value(row, key);
  if (typeof content === 'string' || typeof content === 'number' || isValidElement(content)) {
    return content;
  }
  return null;
}

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  const left = typeof a === 'string' ? a : '';
  const right = typeof b === 'string' ? b : '';
  return left.localeCompare(right);
}

function order<T extends object>(options: SortOptions<T>, sort?: TableSort): readonly T[] {
  const { rows, columns } = options;
  if (!sort || options.sort !== undefined) {
    return rows;
  }
  const column = columns.find((item) => item.key === sort.key && item.sortable);
  if (!column) {
    return rows;
  }
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const result = column.compare?.(a, b) ?? compare(value(a, sort.key), value(b, sort.key));
    return sign * result;
  });
}

export function useTableSort<T extends object>(
  options: SortOptions<T>,
): {
  rows: readonly T[];
  sort: TableSort | null | undefined;
  toggle: (key: string) => void;
} {
  const [local, setLocal] = useState<TableSort>();
  const sort = options.sort === undefined ? local : options.sort;
  function toggle(key: string): void {
    const descending = sort?.key === key && sort.direction === 'ascending';
    const next: TableSort = { key, direction: descending ? 'descending' : 'ascending' };
    if (options.sort === undefined) {
      setLocal(next);
    }
    options.onSort?.(next);
  }
  return { rows: order(options, local), sort, toggle };
}
