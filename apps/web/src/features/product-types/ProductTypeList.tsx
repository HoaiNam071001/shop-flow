import { Alert, Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { ProductTypeFilters } from './ProductTypeFilters';
import { ProductTypeTable } from './ProductTypeTable';
import { type useProductTypes } from './product-types-api';
import styles from './product-types.module.css';
import { filterTypes, type ProductTypesScreenState } from './use-product-types-screen';

type Props = { list: ReturnType<typeof useProductTypes>; state: ProductTypesScreenState };

function listCount(
  data: Props['list']['data'],
  count: number,
  matched: number,
): string | undefined {
  if (!data) {
    return undefined;
  }
  return tf(count === matched ? 'productTypes.loaded' : 'productTypes.loadedFiltered', {
    count,
    matched,
  });
}

function loadError({ list }: Pick<Props, 'list'>): ReactNode {
  if (!list.isError) {
    return null;
  }
  const retry = list.isFetchNextPageError ? list.fetchNextPage : list.refetch;
  return (
    <Alert
      tone="danger"
      action={
        <Button
          size="sm"
          variant="secondary"
          disabled={list.isFetching}
          onClick={() => {
            void retry();
          }}
        >
          {t('error.retry')}
        </Button>
      }
    >
      {t(list.isFetchNextPageError ? 'productTypes.moreError' : 'productTypes.loadError')}
    </Alert>
  );
}

export function ProductTypeList({ list, state }: Props): ReactNode {
  const loaded = list.data?.pages.flatMap((page) => page.items) ?? [];
  const rows = filterTypes(loaded, state);
  const filtered = state.status !== 'all' || state.q.trim() !== '';
  const filteredTitle = list.hasNextPage
    ? 'productTypes.noLoadedResults'
    : 'productTypes.noResults';
  return (
    <>
      <ProductTypeFilters state={state} count={listCount(list.data, loaded.length, rows.length)} />
      {loadError({ list })}
      {list.data || list.isPending ? (
        <ProductTypeTable
          rows={rows}
          loading={list.isPending}
          onOpen={(type) => {
            state.setEditing({ type });
          }}
          emptyTitle={t(filtered ? filteredTitle : 'productTypes.empty')}
        />
      ) : null}
      {list.hasNextPage && !list.isFetchNextPageError ? (
        <div className={styles.pagination}>
          <Button
            size="sm"
            variant="secondary"
            loading={list.isFetchingNextPage}
            disabled={list.isFetching}
            onClick={() => {
              void list.fetchNextPage();
            }}
          >
            {t('productTypes.more')}
          </Button>
        </div>
      ) : null}
    </>
  );
}
