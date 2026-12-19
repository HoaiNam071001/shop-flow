import type { ModifierGroup } from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLayoutEffect, useRef } from 'react';

import { modifierGroupsKey, type ModifierGroupsCaller } from '@/lib/modifier-groups-query';

import type { Offset } from './OrderButtons';
import { bySort } from './modifier-group-form';
import { patchGroup } from './modifier-groups-api';

type Change = { id: string; sort: number; previous: number };

function planSwap(rows: readonly ModifierGroup[], from: number, to: number): Change[] {
  const current = rows[from];
  const neighbor = rows[to];
  if (!current || !neighbor) {
    return [];
  }
  const swapped = [...rows];
  swapped[from] = { ...neighbor, sort: current.sort };
  swapped[to] = { ...current, sort: neighbor.sort };
  // Equal sort values are valid legacy data. Use positions when swapping sort values cannot
  // produce the requested order with the same tie-breaker used by the list.
  const sorted = [...swapped].sort(bySort);
  const needsPositions = !sorted.every((row, position) => row.id === swapped[position]?.id);
  const originals = new Map(rows.map(({ id, sort }) => [id, sort]));
  return swapped.flatMap((group, index) => {
    const previous = originals.get(group.id) ?? group.sort;
    const sort = needsPositions ? index : group.sort;
    return sort === previous ? [] : [{ id: group.id, sort, previous }];
  });
}

async function rollback(token: string, applied: Change[], cause: unknown): Promise<never> {
  const failures: unknown[] = [];
  for (const { id, previous } of applied.reverse()) {
    try {
      await patchGroup(token, id, { sort: previous });
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length > 0) {
    throw new AggregateError([cause, ...failures], 'Could not restore modifier group order');
  }
  throw cause;
}

async function writeOrder(token: string, changes: Change[]): Promise<void> {
  const applied: Change[] = [];
  try {
    for (const change of changes) {
      await patchGroup(token, change.id, { sort: change.sort });
      applied.push(change);
    }
  } catch (error) {
    await rollback(token, applied, error);
  }
}

type OrderControls = {
  busy: boolean;
  error: boolean;
  move: (index: number, offset: Offset, button: HTMLButtonElement) => void;
};

export function useModifierGroupOrder(
  caller: ModifierGroupsCaller,
  rows: readonly ModifierGroup[],
): OrderControls {
  const client = useQueryClient();
  const locked = useRef(false);
  const focus = useRef<HTMLButtonElement>(null);
  const mutation = useMutation({
    mutationFn: (changes: Change[]) => writeOrder(caller.token, changes),
    onSettled: () => client.invalidateQueries({ queryKey: modifierGroupsKey(caller.userId) }),
  });
  useLayoutEffect(() => {
    if (focus.current?.isConnected && document.activeElement === document.body) {
      focus.current.focus();
    }
    if (!mutation.isPending) {
      focus.current = null;
    }
  }, [rows, mutation.isPending]);

  function move(index: number, offset: Offset, button: HTMLButtonElement): void {
    const changes = planSwap(rows, index, index + offset);
    if (locked.current || changes.length === 0) {
      return;
    }
    locked.current = true;
    focus.current = button;
    mutation.mutate(changes, {
      onSettled: () => {
        locked.current = false;
      },
    });
  }

  return { busy: mutation.isPending, error: mutation.isError, move };
}
