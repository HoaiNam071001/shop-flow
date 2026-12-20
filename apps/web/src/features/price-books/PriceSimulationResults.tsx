import { formatMoney } from '@shopflow/utils';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { PriceLoadState } from './PriceLoadState';
import { PriceMore } from './PriceMore';
import { PriceTable } from './PriceTable';
import styles from './price-books.module.css';
import type { usePriceSimulation } from './price-queries';

const columns = [{ label: 'prices.excluded' }, { label: 'prices.reason' }] as const;
export function PriceSimulationResults({
  result,
}: {
  result: ReturnType<typeof usePriceSimulation>;
}): ReactNode {
  const first = result.data?.pages[0];
  const items = result.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <>
      <PriceLoadState
        loading={result.isFetching && result.isPending}
        error={result.isError ? 'prices.simError' : undefined}
        retry={() => {
          void (result.isFetchNextPageError ? result.fetchNextPage() : result.refetch());
        }}
      />
      {first && (
        <div className={cx(styles.heading, styles.selection)} role="status">
          <span>
            {tf('prices.appliedPrice', { name: first.winnerName ?? t('prices.variantBase') })}
          </span>
          <strong className={styles.money}>{formatMoney(first.price)}</strong>
        </div>
      )}
      {items.length > 0 && (
        <PriceTable label="prices.exclusions" columns={columns}>
          {items.map(({ id, name, reason }) => (
            <tr key={id}>
              <th scope="row">{name}</th>
              <td>{t(reason === 'expired' ? 'prices.expiredBadge' : `prices.${reason}`)}</td>
            </tr>
          ))}
        </PriceTable>
      )}
      <PriceMore
        available={result.hasNextPage}
        pending={result.isFetching}
        more={() => {
          void result.fetchNextPage();
        }}
      />
    </>
  );
}
