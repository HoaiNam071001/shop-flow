import type { PriceBookPage } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t, tf, type MessageKey } from '@/i18n';

import { PriceBookListRow } from './PriceBookListRow';
import { PriceLoadState } from './PriceLoadState';
import { PriceMore } from './PriceMore';
import { PriceTable } from './PriceTable';
import type { PriceBookAccess } from './price-book-access';
import { displayDate } from './price-book-form';
import styles from './price-books.module.css';
import type { usePriceList } from './use-price-list';

type Props = { access: PriceBookAccess; state: ReturnType<typeof usePriceList> };
const columns = [
  { label: 'prices.shortName' },
  { label: 'prices.scope' },
  { label: 'prices.validity' },
  { label: 'prices.priority', number: true },
  { label: 'prices.lineCount', number: true },
  { label: 'prices.actions' },
] satisfies { label: MessageKey; number?: boolean }[];

function emptyText(filtered: boolean, manage: boolean): string {
  if (filtered) {
    return t('prices.noMatches');
  }
  return t(manage ? 'prices.empty' : 'prices.emptyReadOnly');
}

function countLabel(page: PriceBookPage, count: number): ReactNode {
  return (
    <div className={styles.meta}>
      <span role="status">{tf('prices.count', { count: count, total: page.total })}</span>
      <time dateTime={page.now}>{tf('prices.clock', { time: displayDate(page.now) })}</time>
    </div>
  );
}

export function PriceBookListResults({ access, state }: Props): ReactNode {
  const { list, filter, pending, selectToggle } = state;
  const first = list.data?.pages[0];
  const rows = list.data?.pages.flatMap(({ items }) => items) ?? [];

  return (
    <>
      <PriceLoadState
        loading={list.isPending}
        error={list.isError ? 'prices.loadError' : undefined}
        retry={() => {
          void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch());
        }}
      />
      {first && countLabel(first, rows.length)}
      {first && rows.length === 0 && (
        <p className={styles.empty} role="status">
          {emptyText(filter.filtered, access.manage)}
        </p>
      )}
      {rows.length > 0 && (
        <PriceTable label="prices.list" columns={columns}>
          {rows.map((book) => (
            <PriceBookListRow
              key={book.id}
              book={book}
              access={access}
              pending={pending}
              toggle={selectToggle}
            />
          ))}
        </PriceTable>
      )}
      <PriceMore
        available={list.hasNextPage}
        pending={list.isFetching}
        more={() => {
          void list.fetchNextPage();
        }}
      />
    </>
  );
}
