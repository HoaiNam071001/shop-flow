import { modifierGroupPageSchema, type ModifierGroup } from '@shopflow/contracts';
import { useQuery } from '@tanstack/react-query';

import { MODIFIER_GROUPS_PATH } from '@/lib/catalog-api';
import { all } from '@/lib/cursor-pages';

export type ModifierGroupsCaller = { token: string; userId: string };

export function modifierGroupsKey(userId: string): readonly [string, string] {
  return [MODIFIER_GROUPS_PATH, userId];
}

export function useModifierGroups(
  { token, userId }: ModifierGroupsCaller,
  enabled = true,
): ReturnType<typeof useQuery<ModifierGroup[]>> {
  return useQuery({
    queryKey: modifierGroupsKey(userId),
    enabled,
    queryFn: ({ signal }) => all(MODIFIER_GROUPS_PATH, modifierGroupPageSchema, { token, signal }),
  });
}
