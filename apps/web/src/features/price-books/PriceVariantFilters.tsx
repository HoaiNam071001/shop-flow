import { Dropdown } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { PriceLoadState } from './PriceLoadState';
import { PriceVariantSearch } from './PriceVariantSearch';
import { priceLinks } from './price-book-access';
import styles from './price-books.module.css';
import type { usePricePicker } from './use-price-picker';

export function PriceVariantFilters({
  state,
}: {
  state: ReturnType<typeof usePricePicker>;
}): ReactNode {
  const { filters, categories } = state;
  return (
    <>
      <div className={styles.grid}>
        <PriceVariantSearch search={filters.search} setSearch={filters.setSearch} />
        <Dropdown
          label={t('prices.category')}
          manage={priceLinks.categories}
          value={filters.categoryId}
          options={[
            { value: '', label: t('prices.allCategories') },
            ...(categories.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onChange={filters.setCategoryId}
          disabled={categories.isPending || categories.isError}
        />
      </div>
      {categories.isError && (
        <PriceLoadState
          error="failed"
          retry={() => {
            void categories.refetch();
          }}
        />
      )}
    </>
  );
}
