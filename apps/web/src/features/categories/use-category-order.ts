import type { Category } from '@shopflow/contracts';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

import { categoriesKey, type CategoriesCaller } from '@/lib/categories-query';

import { updateCategory } from './categories-api';
import type { SortChange } from './category-tree';

type Reorder = { changes: SortChange[]; original: readonly Category[] };

async function patchOrder(token: string, { id, ...patch }: SortChange): Promise<void> {
  await updateCategory(token, id, patch);
}

function previousChanges({ changes, original }: Reorder): Map<string, SortChange> {
  const rows = new Map(original.map((row) => [row.id, row]));
  return new Map(
    changes.flatMap(({ id, parentId }) => {
      const row = rows.get(id);
      if (!row) {
        return [];
      }
      const rollback = {
        id,
        sort: row.sort,
        ...(parentId !== undefined ? { parentId: row.parentId } : {}),
      };
      return [[id, rollback]];
    }),
  );
}

async function restoreOrder(token: string, applied: SortChange[], cause: unknown): Promise<never> {
  const failures: unknown[] = [];
  for (const patch of [...applied].reverse()) {
    try {
      await patchOrder(token, patch);
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length > 0) {
    throw new AggregateError([cause, ...failures], 'Could not restore category order');
  }
  throw cause;
}

async function saveOrder(token: string, job: Reorder): Promise<void> {
  const previous = previousChanges(job);
  const applied: SortChange[] = [];
  try {
    for (const change of job.changes) {
      await patchOrder(token, change);
      const rollback = previous.get(change.id);
      if (rollback) {
        applied.push(rollback);
      }
    }
  } catch (error) {
    await restoreOrder(token, applied, error);
  }
}

function optimisticallyOrder(rows: readonly Category[], changes: SortChange[]): Category[] {
  const patches = new Map(changes.map(({ id, ...patch }) => [id, patch]));
  return rows.map((row) => ({ ...row, ...patches.get(row.id) }));
}

export function useCategoryOrder({
  token,
  userId,
}: CategoriesCaller): UseMutationResult<void, Error, Reorder, Category[] | undefined> {
  const client = useQueryClient();
  const queryKey = categoriesKey(userId);
  return useMutation({
    mutationFn: (job) => saveOrder(token, job),
    onMutate: async ({ changes, original }) => {
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData<Category[]>(queryKey);
      client.setQueryData(queryKey, optimisticallyOrder(previous ?? original, changes));
      return previous;
    },
    onError: (_error, _job, previous) => {
      client.setQueryData(queryKey, previous);
    },
    onSettled: () => client.invalidateQueries({ queryKey }),
  });
}
