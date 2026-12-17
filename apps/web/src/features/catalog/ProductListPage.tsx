import { productPageSchema } from '@shopflow/contracts';
import { Alert, Button, Toolbar, buttonClassName } from '@shopflow/ui';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';
import { getJson } from '@/lib/api-client';

import { ListFilters } from './ListFilters';
import { ProductTable } from './ProductTable';
import styles from './admin.module.css';
import { products, useCategories, type Access } from './data';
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
/** Filter state for the product list: the two filters and whether the sheet is open. */
function useListFilters() {
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState(false);
  const count = [status, category].filter(Boolean).length;
  const label =
    count === 0
      ? t('catalog.filters')
      : t('catalog.filtersCount').replace('{count}', String(count));
  return { status, setStatus, category, setCategory, open, setOpen, label };
}

type ListActionsProps = { filterLabel: string; manage: boolean; onFilters: () => void };

function ListActions({ filterLabel, manage, onFilters }: ListActionsProps): ReactNode {
  return (
    <>
      <Button size="sm" onClick={onFilters}>
        {filterLabel}
      </Button>
      {manage ? (
        <a className={buttonClassName({ variant: 'primary', size: 'sm' })} href={ROUTES.create}>
          {t('create')}
        </a>
      ) : null}
    </>
  );
}

type ListBodyProps = { list: ReturnType<typeof useProducts>; manage: boolean };

/** The table (or its error) and the "load more" button below it. */
function ListBody({ list, manage }: ListBodyProps): ReactNode {
  if (list.isError) {
    return <Alert tone="danger">{t('failed')}</Alert>;
  }
  const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <>
      <ProductTable rows={rows} manage={manage} loading={list.isPending} />
      {list.hasNextPage ? (
        <Button
          className={styles.more}
          loading={list.isFetchingNextPage}
          disabled={list.isFetching}
          onClick={() => {
            void list.fetchNextPage();
          }}
        >
          {t('more')}
        </Button>
      ) : null}
    </>
  );
}

export function ProductListPage(access: Access): ReactNode {
  const filters = useListFilters();
  const categories = useCategories(access);
  const list = useProducts(access, filters.status, filters.category);
  return (
    <>
      <Toolbar
        title={t('products')}
        titleAs="h1"
        trailing={
          <ListActions
            filterLabel={filters.label}
            manage={access.manage}
            onFilters={() => {
              filters.setOpen(true);
            }}
          />
        }
      />
      <ListFilters
        open={filters.open}
        status={filters.status}
        category={filters.category}
        setStatus={filters.setStatus}
        setCategory={filters.setCategory}
        onClose={() => {
          filters.setOpen(false);
        }}
        categories={categories.data ?? []}
      />
      {categories.isError ? <Alert tone="warning">{t('catalog.categoriesFailed')}</Alert> : null}
      <ListBody list={list} manage={access.manage} />
    </>
  );
}
