import type { ProductType } from '@shopflow/contracts';
import { useState } from 'react';

import { normalizeSearch } from '@/lib/normalize-search';

export const STATUSES = {
  active: { label: 'productTypes.active', isActive: true },
  off: { label: 'productTypes.off', isActive: false },
  all: { label: 'productTypes.all', isActive: undefined },
} as const;
export type Status = keyof typeof STATUSES;

export type TypeFilters = { status: Status; q: string };

function matches(type: ProductType, query: string): boolean {
  const terms = [type.name, type.key, ...type.attributes.flatMap(({ label, key }) => [label, key])];
  return terms.some((term) => normalizeSearch(term).includes(query));
}

export function filterTypes(rows: ProductType[], { status, q }: TypeFilters): ProductType[] {
  const query = normalizeSearch(q);
  const { isActive } = STATUSES[status];
  return rows.filter(
    (row) => (isActive === undefined || row.isActive === isActive) && matches(row, query),
  );
}

type Notice = { id: number; text: string };
export type ProductTypesScreenState = TypeFilters & {
  setStatus: (status: Status) => void;
  setQ: (q: string) => void;
  editing?: { type?: ProductType };
  setEditing: (editing?: { type?: ProductType }) => void;
  notice?: Notice;
  notify: (text: string) => void;
};

export function useProductTypesScreen(): ProductTypesScreenState {
  const [status, setStatus] = useState<Status>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<{ type?: ProductType }>();
  const [notice, setNotice] = useState<Notice>();
  return {
    status,
    setStatus,
    q,
    setQ,
    editing,
    setEditing,
    notice,
    notify: (text) => {
      setEditing(undefined);
      setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
    },
  };
}
