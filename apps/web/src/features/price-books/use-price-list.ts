import { priceBookSchema, type PriceBookListRow } from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { t } from '@/i18n';
import { patchJson } from '@/lib/api-client';

import type { PriceBookAccess } from './price-book-access';
import { usePriceFilter } from './price-filter';
import { PRICE_BOOKS, priceBookPath, usePriceBooks } from './price-queries';
import { usePriceNotice } from './use-price-notice';

type ListState = ReturnType<typeof usePriceNotice> & {
  filter: ReturnType<typeof usePriceFilter>;
  list: ReturnType<typeof usePriceBooks>;
  simulation: boolean;
  setSimulation: (open: boolean) => void;
  toggling?: PriceBookListRow;
  selectToggle: (book?: PriceBookListRow) => void;
  toggle: () => void;
  pending: boolean;
  error: boolean;
};

export function usePriceList(access: PriceBookAccess): ListState {
  const filter = usePriceFilter();
  const list = usePriceBooks(access, filter.query);
  const client = useQueryClient();
  const [simulation, setSimulation] = useState(false);
  const [toggling, setToggling] = useState<PriceBookListRow>();
  const notices = usePriceNotice();
  const change = useMutation({
    mutationFn: (book: PriceBookListRow) =>
      patchJson(priceBookPath(book.id), priceBookSchema, {
        token: access.token,
        body: { isActive: !book.isActive },
      }),
    onSuccess: async (book) => {
      setToggling(undefined);
      notices.notify(t(book.isActive ? 'prices.turnedOn' : 'prices.turnedOff'));
      await client.invalidateQueries({ queryKey: [PRICE_BOOKS, access.userId] });
    },
  });
  function selectToggle(book?: PriceBookListRow): void {
    if (!change.isPending) {
      change.reset();
      setToggling(book);
    }
  }
  return {
    ...notices,
    filter,
    list,
    simulation,
    setSimulation,
    toggling,
    selectToggle,
    pending: change.isPending,
    error: change.isError,
    toggle: () => {
      if (toggling && !change.isPending) {
        change.mutate(toggling);
      }
    },
  };
}
