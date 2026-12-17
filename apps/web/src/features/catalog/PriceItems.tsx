import {
  priceBookDetailSchema,
  priceBookItemSchema,
  upsertPriceItemsSchema,
} from '@shopflow/contracts';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';
import { getJson, writeEmpty } from '@/lib/api-client';

import { Editor } from './Editor';
import { Field } from './Field';
import { ItemRow } from './ItemRow';
import { bookPath, books } from './prices';
type Props = { token: string; userId: string; id: string };
export function PriceItems({ token, userId, id }: Props): ReactNode {
  const { query, remove, items } = useItems({ token, userId, id });
  if (query.isPending) {
    return <p>{t('loading')}</p>;
  }
  if (!query.data) {
    return <p role="alert">{t('failed')}</p>;
  }
  const rows = query.data.pages.flatMap((page) => page.items);
  return (
    <>
      <h3>{t('items')}</h3>
      <Editor
        schema={priceBookItemSchema}
        resource={books}
        initial={{ variantId: '' }}
        action="putPrice"
        submit={async (item) =>
          writeEmpty(items, { token, method: 'PUT', body: upsertPriceItemsSchema.parse([item]) })
        }
      >
        <Field name="variantId" label="variantId" />
        <Field name="price" label="price" type="number" />
      </Editor>
      {!rows.length ? <p>{t('noRecords')}</p> : null}
      {rows.map((row) => (
        <ItemRow key={row.variantId} row={row} pending={remove.isPending} remove={remove.mutate} />
      ))}
      {remove.isError ? <p role="alert">{t('saveFailed')}</p> : null}
      {query.isError ? <p role="alert">{t('failed')}</p> : null}
      {query.hasNextPage ? (
        <button
          disabled={query.isFetching}
          onClick={() => {
            void query.fetchNextPage();
          }}
        >
          {t('more')}
        </button>
      ) : null}
    </>
  );
}
function useItems({ token, userId, id }: Props) {
  const client = useQueryClient();
  const path = bookPath(id);
  const items = path + '/items';
  const queryKey = [books, userId, id];
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: '',
    queryFn: ({ signal, pageParam }) =>
      getJson(
        pageParam ? path + '?' + new URLSearchParams({ cursor: pageParam }).toString() : path,
        priceBookDetailSchema,
        { token, signal },
      ),
    getNextPageParam: (last) => last.nextCursor,
  });
  const remove = useMutation({
    mutationFn: async (variantId: string) =>
      writeEmpty(`${items}/${variantId}`, { token, method: 'DELETE' }),
    onSuccess: async () => client.invalidateQueries({ queryKey }),
  });
  return { query, remove, items };
}
