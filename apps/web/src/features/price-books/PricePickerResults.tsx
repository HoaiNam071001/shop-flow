import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { PriceLoadState } from './PriceLoadState';
import { PriceMore } from './PriceMore';
import type { usePriceVariants } from './price-queries';

type Props = { query: ReturnType<typeof usePriceVariants>; count: number; children?: ReactNode };
export function PricePickerResults({ query, count, children }: Props): ReactNode {
  return (
    <>
      <PriceLoadState
        loading={query.isPending}
        error={query.isError ? 'prices.pickError' : undefined}
        retry={() => {
          void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch());
        }}
      />
      {query.isSuccess && !count && <p role="status">{t('prices.pickEmpty')}</p>}
      {count > 0 && children}
      <PriceMore
        available={query.hasNextPage}
        pending={query.isFetching}
        more={() => {
          void query.fetchNextPage();
        }}
      />
    </>
  );
}
