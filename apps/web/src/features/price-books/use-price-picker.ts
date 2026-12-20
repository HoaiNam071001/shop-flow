import { PAGE_SIZE_DEFAULT, type PriceVariant } from '@shopflow/contracts';
import { useState } from 'react';

import { useCategories } from '@/lib/categories-query';
import { useDebouncedValue } from '@/lib/use-debounced-value';

import type { PriceBookAccess } from './price-book-access';
import { usePriceVariants } from './price-queries';

type Filters = {
  search: string;
  setSearch: (value: string) => void;
  categoryId: string;
  setCategoryId: (value: string) => void;
};
type Picker = {
  filters: Filters;
  categories: ReturnType<typeof useCategories>;
  variants: ReturnType<typeof usePriceVariants>;
  rows: PriceVariant[];
  selected: PriceVariant[];
  select: (ids: string[]) => void;
};
export function usePricePicker(access: PriceBookAccess): Picker {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [selected, setSelected] = useState<PriceVariant[]>([]);
  const searchTerm = useDebouncedValue(search.trim());
  const categories = useCategories(access);
  const variants = usePriceVariants(access, {
    limit: PAGE_SIZE_DEFAULT,
    q: searchTerm || undefined,
    categoryId: categoryId || undefined,
  });
  const rows = variants.data?.pages.flatMap(({ items }) => items) ?? [];
  function select(ids: string[]): void {
    const options = new Map([...selected, ...rows].map((variant) => [variant.variantId, variant]));
    setSelected(
      ids.flatMap((id) => {
        const variant = options.get(id);
        return variant ? [variant] : [];
      }),
    );
  }
  return {
    filters: { search, setSearch, categoryId, setCategoryId },
    categories,
    variants,
    rows,
    selected,
    select,
  };
}
