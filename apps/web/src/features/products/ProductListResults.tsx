import { Button, EmptyState } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { ProductNotice } from './ProductNotice';
import { ProductTable } from './ProductTable';
import type { ProductAccess } from './product-access';
import buttonStyles from './product-buttons.module.css';
import { isNotFound } from './product-errors';
import styles from './products.module.css';
import type { useProductListScreen } from './use-product-list-screen';

type Props = { access: ProductAccess; state: ReturnType<typeof useProductListScreen> };

function listNotice({ lookups, list, filters }: Props['state']): ReactNode {
  const queries = [lookups.types, lookups.categories, lookups.branches, list];
  const failed = queries.filter((query) => query.isError && query.data === undefined);
  if (failed.length) {
    const branchError = isNotFound(list.error) && filters.query.branchId;
    return (
      <ProductNotice
        error={t(branchError ? 'products.filterBranchError' : 'products.loadFailed')}
        retry={() => {
          failed.forEach((query) => {
            void query.refetch();
          });
        }}
      />
    );
  }
  return queries.some((query) => query.isPending) ? <ProductNotice /> : null;
}

function emptyResults({ state, access }: Props): ReactNode {
  const { filtered } = state.filters;
  const emptyHelp = access.manage ? t('products.emptyHelp') : undefined;
  return (
    <div className={styles.empty}>
      <EmptyState
        title={t(filtered ? 'products.noResults' : 'products.empty')}
        description={filtered ? t('products.noResultsHelp') : emptyHelp}
      />
    </div>
  );
}

function productRows(data: Props['state']['list']['data']) {
  return data?.pages.flatMap((page) => page.items) ?? [];
}

export function ProductListResults(props: Props): ReactNode {
  const { state, access } = props;
  const { list, lookups, change } = state;
  const notice = listNotice(state);
  if (notice) {
    return notice;
  }
  const rows = productRows(list.data);
  if (!rows.length) {
    return emptyResults(props);
  }
  return (
    <>
      <ProductTable
        rows={rows}
        access={access}
        pending={change.isPending}
        references={{
          types: lookups.types.data ?? [],
          categories: lookups.categories.data ?? [],
          branches: lookups.branches.data ?? [],
        }}
        onScope={(product) => {
          state.open({ mode: 'scope', product });
        }}
        onStatus={state.status}
      />
      {list.isFetchNextPageError ? <ProductNotice error={t('products.moreFailed')} /> : null}
      {list.hasNextPage ? (
        <div className={styles.more}>
          <Button
            size="sm"
            className={buttonStyles.button}
            variant="secondary"
            disabled={list.isFetching}
            loading={list.isFetchingNextPage}
            onClick={() => {
              void list.fetchNextPage();
            }}
          >
            {t(list.isFetchNextPageError ? 'error.retry' : 'products.more')}
          </Button>
        </div>
      ) : null}
    </>
  );
}
