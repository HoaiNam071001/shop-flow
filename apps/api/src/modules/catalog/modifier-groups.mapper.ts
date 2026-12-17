import type { Prisma } from '@prisma/client';
import {
  modifierSchema,
  modifierGroupSchema,
  type Modifier,
  type ModifierGroup,
} from '@shopflow/contracts';
const MODIFIER_GROUP_INCLUDE = {
  modifiers: { orderBy: [{ sort: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.ModifierGroupInclude;

export function modifierGroupInclude(
  organizationId: string,
): typeof MODIFIER_GROUP_INCLUDE & { modifiers: { where: Prisma.ModifierWhereInput } } {
  return {
    ...MODIFIER_GROUP_INCLUDE,
    modifiers: { ...MODIFIER_GROUP_INCLUDE.modifiers, where: { organizationId } },
  };
}

export function toModifier(row: Prisma.ModifierGetPayload<object>): Modifier {
  return modifierSchema.parse(row);
}
export function toModifierGroup(
  row: Prisma.ModifierGroupGetPayload<{ include: typeof MODIFIER_GROUP_INCLUDE }>,
): ModifierGroup {
  return modifierGroupSchema.parse(row);
}
const MAX_SORT = 2_147_483_647;
export function nextModifierSort(last: number | null): number {
  return Math.min(MAX_SORT, (last ?? -1) + 1);
}
