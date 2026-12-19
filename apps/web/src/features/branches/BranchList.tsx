import { type BranchDetail } from '@shopflow/contracts';
import { Alert, Button } from '@shopflow/ui';
import { type UseQueryResult } from '@tanstack/react-query';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { BranchFilters } from './BranchFilters';
import { BranchTable } from './BranchTable';
import { countText } from './branch-labels';
import { type BranchesScreenState } from './use-branches-screen';

type BranchListProps = {
  list: UseQueryResult<BranchDetail[]>;
  state: BranchesScreenState;
};

/** Filters and the table, or the load error with a retry. */
export function BranchList({ list, state }: BranchListProps): ReactNode {
  return (
    <>
      <BranchFilters
        status={state.status}
        onStatus={state.setStatus}
        onSearch={state.setQ}
        count={list.isSuccess ? countText(list.data.length) : undefined}
      />
      {list.isError ? (
        <Alert
          tone="danger"
          action={
            <Button size="sm" variant="secondary" onClick={() => void list.refetch()}>
              {t('error.retry')}
            </Button>
          }
        >
          {t('branches.loadError')}
        </Alert>
      ) : (
        <BranchTable
          rows={list.data ?? []}
          loading={list.isPending}
          emptyTitle={t(state.q ? 'branches.emptySearch' : 'branches.emptyStatus')}
          onOpen={(branch) => {
            state.setEditing({ branch });
          }}
        />
      )}
    </>
  );
}
