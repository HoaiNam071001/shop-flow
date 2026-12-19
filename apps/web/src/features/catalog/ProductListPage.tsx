import { productPageSchema } from '@shopflow/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { getJson } from '@/lib/api-client';
import { useCategories } from '@/lib/categories-query';

import { ListFilters } from './ListFilters';
import { ProductTable } from './ProductTable';
import styles from './catalog.module.css';
import { products, type Access } from './data';
function useProducts({ userId, token }: Access, status: string, categoryId: string) {
  return useInfiniteQuery({
    queryKey: [products, userId, status, categoryId],
    initialPageParam: '',
    queryFn: ({ signal, pageParam }) => {
      const query = new URLSearchParams();
      if (status) {
        query.set('status', status);
      }
      if (categoryId) {
        query.set('categoryId', categoryId);
      }
      if (pageParam) {
        query.set('cursor', pageParam);
      }
      return getJson(
        query.size === 0 ? products : products + '?' + query.toString(),
        productPageSchema,
        { token, signal },
      );
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}
export function ProductListPage(access: Access): ReactNode {
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const categories = useCategories(access);
  const list = useProducts(access, status, category);
  const rows = list.data?.pages.flatMap((page) => page.items);
  return (
    <>
      <div className={styles.row}>
        <h1>{t('products')}</h1>
        {access.manage ? <a href={ROUTES.create}>{t('create')}</a> : null}
      </div>
      <ListFilters
        {...{ status, setStatus, category, setCategory }}
        categories={categories.data ?? []}
      />
      {list.isError || categories.isError ? <p role="alert">{t('failed')}</p> : null}
      {[list, categories].some((query) => query.isPending) ? <p>{t('loading')}</p> : null}
      {rows ? <ProductTable rows={rows} manage={access.manage} /> : null}
      {list.hasNextPage ? (
        <button
          disabled={list.isFetching}
          onClick={() => {
            void list.fetchNextPage();
          }}
        >
          {t(list.isFetchingNextPage ? 'loading' : 'more')}
        </button>
      ) : null}
    </>
  );
}
