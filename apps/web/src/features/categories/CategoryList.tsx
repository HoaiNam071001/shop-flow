import { Alert, Button, EmptyState, Skeleton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { CategoryFilters } from './CategoryFilters';
import { CategoryTable } from './CategoryTable';
import styles from './categories.module.css';
import type { useCategoriesScreen } from './use-categories-screen';

type Props = { state: ReturnType<typeof useCategoriesScreen>; manage: boolean };
const SKELETON_ROWS = ['first', 'second', 'third'] as const;

function results({ state, manage }: Props): ReactNode {
  const { list, view } = state;
  if (list.isPending) {
    return (
      <div className={styles.loading} role="status" aria-label={t('categories.loading')}>
        {SKELETON_ROWS.map((row) => (
          <Skeleton key={row} />
        ))}
      </div>
    );
  }
  if (list.isError) {
    return (
      <Alert
        tone="danger"
        action={
          <Button
            size="sm"
            variant="secondary"
            disabled={list.isFetching}
            onClick={() => {
              void list.refetch();
            }}
          >
            {t('error.retry')}
          </Button>
        }
      >
        {t('categories.loadError')}
      </Alert>
    );
  }
  if (view.rows.length > 0) {
    return <CategoryTable state={state} manage={manage} />;
  }
  const empty = manage ? 'categories.empty' : 'categories.emptyReadOnly';
  return (
    <div className={styles.empty}>
      <EmptyState icon="layers" title={t(list.data.length ? 'categories.noResults' : empty)} />
    </div>
  );
}

export function CategoryList(props: Props): ReactNode {
  const { list, view } = props.state;
  return (
    <>
      <CategoryFilters view={view} count={list.isError ? undefined : list.data?.length} />
      {results(props)}
    </>
  );
}
