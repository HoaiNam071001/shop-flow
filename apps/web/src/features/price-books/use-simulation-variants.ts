import { PAGE_SIZE_DEFAULT, type PriceVariant } from '@shopflow/contracts';
import { useState } from 'react';

import { useDebouncedValue } from '@/lib/use-debounced-value';

import type { PriceBookAccess } from './price-book-access';
import { usePriceVariants } from './price-queries';

type State = {
  query: ReturnType<typeof usePriceVariants>;
  rows: PriceVariant[];
  search: string;
  setSearch: (search: string) => void;
  remember: (id: string) => void;
  find: (id: string) => PriceVariant | undefined;
};

export function useSimulationVariants(access: PriceBookAccess): State {
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<PriceVariant>();
  const q = useDebouncedValue(search.trim());
  const query = usePriceVariants(access, { q: q || undefined, limit: PAGE_SIZE_DEFAULT });
  const rows = query.data?.pages.flatMap(({ items }) => items) ?? [];
  function find(id: string): PriceVariant | undefined {
    return (
      rows.find(({ variantId }) => variantId === id) ??
      (chosen?.variantId === id ? chosen : undefined)
    );
  }
  return {
    query,
    rows,
    search,
    setSearch,
    find,
    remember: (id) => {
      setChosen(find(id));
    },
  };
}
