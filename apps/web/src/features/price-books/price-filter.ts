import { PRICE_BOOK_STATUSES, type PriceBookListQuery } from '@shopflow/contracts';
import { useState } from 'react';

import { useDebouncedValue } from '@/lib/use-debounced-value';

export const ALL_PRICE_SCOPES = 'all';
const BOOKS_PER_PAGE = 5;
type State = {
  search: string;
  setSearch: (value: string) => void;
  branch: string;
  setBranch: (value: string) => void;
  status: string;
  setStatus: (value: string) => void;
  query: Omit<PriceBookListQuery, 'cursor'>;
  filtered: boolean;
};
export function usePriceFilter(): State {
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState(ALL_PRICE_SCOPES);
  const [status, setStatus] = useState(ALL_PRICE_SCOPES);
  const q = useDebouncedValue(search.trim());
  return {
    search,
    setSearch,
    branch,
    setBranch,
    status,
    setStatus,
    query: {
      q: q || undefined,
      branchId: branch === ALL_PRICE_SCOPES ? undefined : branch,
      status: PRICE_BOOK_STATUSES.find((value) => value === status),
      limit: BOOKS_PER_PAGE,
    },
    filtered: Boolean(q || branch !== ALL_PRICE_SCOPES || status !== ALL_PRICE_SCOPES),
  };
}
