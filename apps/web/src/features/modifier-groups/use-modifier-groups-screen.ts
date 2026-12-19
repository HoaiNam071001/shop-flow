import { updateModifierGroupSchema, type ModifierGroup } from '@shopflow/contracts';
import { useMemo, useState } from 'react';

import type { MessageKey } from '@/i18n';
import { useModifierGroups, type ModifierGroupsCaller } from '@/lib/modifier-groups-query';
import { normalizeSearch } from '@/lib/normalize-search';

import { ALL, MULTI, SINGLE, bySort, groupMode } from './modifier-group-form';
import { useModifierGroupOrder } from './use-modifier-group-order';

const EMPTY: readonly ModifierGroup[] = [];
type Notice = { id: number; message: MessageKey };

function useGroupFilter(groups: readonly ModifierGroup[]) {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<string>(ALL);
  const query = normalizeSearch(search);
  const rows = groups.filter(
    (group) =>
      (mode === ALL || groupMode(group) === mode) && normalizeSearch(group.name).includes(query),
  );
  return { rows, mode, setMode, setSearch };
}

export const FILTER_OPTIONS = [
  { value: ALL, label: 'modifierGroups.all' },
  { value: SINGLE, label: 'modifierGroups.single' },
  { value: MULTI, label: 'modifierGroups.topping' },
] as const;

function nextSort(groups: readonly ModifierGroup[]): number {
  const last = groups.at(-1)?.sort ?? -1;
  const next = last + 1;
  return updateModifierGroupSchema.innerType().shape.sort.safeParse(next).success ? next : last;
}

type ScreenState = {
  list: ReturnType<typeof useModifierGroups>;
  groups: readonly ModifierGroup[];
  filter: ReturnType<typeof useGroupFilter>;
  order: ReturnType<typeof useModifierGroupOrder>;
  editing?: { group?: ModifierGroup };
  setEditing: (editing?: { group?: ModifierGroup }) => void;
  notice?: Notice;
  saved: () => void;
  appendSort: number;
};

export function useModifierGroupsScreen(caller: ModifierGroupsCaller): ScreenState {
  const list = useModifierGroups(caller);
  const groups = useMemo(() => (list.data ? [...list.data].sort(bySort) : EMPTY), [list.data]);
  const filter = useGroupFilter(groups);
  const order = useModifierGroupOrder(caller, groups);
  const [editing, setEditing] = useState<{ group?: ModifierGroup }>();
  const [notice, setNotice] = useState<Notice>();
  function saved(): void {
    const message = editing?.group ? 'modifierGroups.saved' : 'modifierGroups.created';
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
    setEditing(undefined);
  }
  return {
    list,
    groups,
    filter,
    order,
    editing,
    setEditing,
    notice,
    saved,
    appendSort: nextSort(groups),
  };
}
