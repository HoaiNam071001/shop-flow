import { CATEGORY_MAX_COUNT, CATEGORY_MAX_DEPTH } from '@shopflow/contracts';
import { SearchField, SegmentedControl } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './categories.module.css';
import { STATUSES, type useCategoryTreeView } from './use-category-tree-view';

type Props = { view: ReturnType<typeof useCategoryTreeView>; count?: number };
const statuses = ['active', 'off', 'all'] as const;

export function CategoryFilters({ view, count }: Props): ReactNode {
  return (
    <div className={styles.filters}>
      <div className={styles.search}>
        <SearchField
          placeholder={t('categories.search')}
          onChange={(event) => {
            view.setInput(event.currentTarget.value);
          }}
          onSearch={view.search}
        />
      </div>
      <SegmentedControl
        label={t('categories.status')}
        options={statuses.map((value) => ({ value, label: t(STATUSES[value].label) }))}
        value={view.status}
        onChange={(value) => {
          const status = statuses.find((option) => option === value);
          if (status) {
            view.setStatus(status);
          }
        }}
      />
      <span className={styles.hint}>
        {tf('categories.scope', { depth: CATEGORY_MAX_DEPTH, count: CATEGORY_MAX_COUNT })}
      </span>
      <span className={styles.spacer} />
      <span className={styles.hint} role="status">
        {count === undefined ? null : tf('categories.count', { count })}
      </span>
    </div>
  );
}
