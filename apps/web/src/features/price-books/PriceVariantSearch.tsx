import { PRODUCT_SEARCH_MAX_LENGTH } from '@shopflow/contracts';
import { TextField } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

export function PriceVariantSearch({
  search,
  setSearch,
}: {
  search: string;
  setSearch: (value: string) => void;
}): ReactNode {
  return (
    <TextField
      type="search"
      label={t('prices.variantSearch')}
      placeholder={t('prices.variantSearchHint')}
      maxLength={PRODUCT_SEARCH_MAX_LENGTH}
      value={search}
      onChange={(event) => {
        setSearch(event.currentTarget.value);
      }}
    />
  );
}
