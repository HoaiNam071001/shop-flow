import { MODIFIERS_PER_GROUP_MAX } from '@shopflow/contracts';
import { Alert, Button, EmptyState, SearchField, SegmentedControl, Skeleton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { ModifierGroupTable } from './ModifierGroupTable';
import styles from './modifier-groups.module.css';
import { FILTER_OPTIONS, type useModifierGroupsScreen } from './use-modifier-groups-screen';

type Props = { state: ReturnType<typeof useModifierGroupsScreen>; manage: boolean };
const SKELETON_ROWS = ['first', 'second', 'third'] as const;

function results({ state, manage }: Props): ReactNode {
  const { list, filter } = state;
  if (list.isPending) {
    return (
      <div className={styles.loading} role="status" aria-label={t('modifierGroups.loading')}>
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
        {t('modifierGroups.loadError')}
      </Alert>
    );
  }
  if (filter.rows.length > 0) {
    return <ModifierGroupTable state={state} manage={manage} />;
  }
  const empty = manage ? 'modifierGroups.empty' : 'modifierGroups.emptyReadOnly';
  const title = t(list.data.length > 0 ? 'modifierGroups.noResults' : empty);
  return (
    <div className={styles.empty}>
      <EmptyState icon="tag" title={title} />
    </div>
  );
}

export function ModifierGroupList(props: Props): ReactNode {
  const { filter, order, list } = props.state;
  return (
    <>
      <div className={styles.filters}>
        <div className={styles.search}>
          <SearchField
            label={t('modifierGroups.search')}
            placeholder={t('modifierGroups.search')}
            onSearch={filter.setSearch}
          />
        </div>
        <SegmentedControl
          label={t('modifierGroups.filter')}
          value={filter.mode}
          options={FILTER_OPTIONS.map(({ value, label }) => ({ value, label: t(label) }))}
          onChange={filter.setMode}
        />
        <span className={styles.hint}>
          {tf('modifierGroups.hint', { max: MODIFIERS_PER_GROUP_MAX })}
        </span>
        {!list.isError && list.data ? (
          <span className={styles.count} role="status">
            {tf('modifierGroups.count', { count: list.data.length })}
          </span>
        ) : null}
      </div>
      {order.error ? <Alert tone="danger">{t('modifierGroups.moveFailed')}</Alert> : null}
      {results(props)}
    </>
  );
}
