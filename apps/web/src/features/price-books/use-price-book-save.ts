import {
  priceBookSchema,
  priceDraftCreateSchema,
  priceDraftSchema,
  type PriceBook,
  type PriceDraft,
} from '@shopflow/contracts';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

import { postJson, putJson } from '@/lib/api-client';

import type { PriceBookAccess } from './price-book-access';
import { PRICE_BOOKS, priceBookPath } from './price-queries';

export function usePriceBookSave(
  { token, userId }: PriceBookAccess,
  id: string | undefined,
): UseMutationResult<PriceBook, Error, PriceDraft> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (draft: PriceDraft) =>
      id === undefined
        ? postJson(`${PRICE_BOOKS}/draft`, priceBookSchema, {
            token,
            body: priceDraftCreateSchema.parse(draft),
          })
        : putJson(`${priceBookPath(id)}/draft`, priceBookSchema, {
            token,
            body: priceDraftSchema.parse(draft),
          }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [PRICE_BOOKS, userId] });
    },
  });
}
