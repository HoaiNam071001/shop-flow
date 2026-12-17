import { z } from 'zod';

import { PRODUCT_NAME_MAX_LENGTH } from './catalog-products';
import { nonNegativeMoneySchema } from './money';
import { cursorQuerySchema, pageSchema } from './pagination';

export const MODIFIERS_PER_GROUP_MAX = 50;
export const MODIFIER_GROUPS_PER_PRODUCT_MAX = 20;
const INT_MAX = 2_147_483_647;
const integer = z
  .number()
  .int()
  .min(-INT_MAX - 1)
  .max(INT_MAX);
const id = z.string().uuid().toLowerCase();
const common = {
  name: z.string().trim().min(1).max(PRODUCT_NAME_MAX_LENGTH),
  isActive: z.boolean(),
  sort: integer,
};
const modifier = z.object({ ...common, priceDelta: nonNegativeMoneySchema.max(INT_MAX) });
const group = z.object({
  ...common,
  minSelect: integer.nonnegative(),
  maxSelect: integer.positive(),
});
const validBounds = ({
  minSelect,
  maxSelect,
}: {
  minSelect?: number;
  maxSelect?: number;
}): boolean => minSelect === undefined || maxSelect === undefined || maxSelect >= minSelect;
const boundsError = { path: ['maxSelect'], message: 'Maximum must cover minimum' };

export const createModifierSchema = modifier
  .extend({ isActive: common.isActive.default(true), sort: integer.optional() })
  .strict();
export const updateModifierSchema = modifier.partial().strict();
export const modifierSchema = modifier.extend({ id });
export const createModifierGroupSchema = group
  .extend({
    minSelect: group.shape.minSelect.default(0),
    maxSelect: group.shape.maxSelect.default(1),
    isActive: common.isActive.default(true),
    sort: integer.default(0),
    modifiers: z.array(createModifierSchema).max(MODIFIERS_PER_GROUP_MAX).default([]),
  })
  .strict()
  .refine(validBounds, boundsError);
export const updateModifierGroupSchema = group.partial().strict().refine(validBounds, boundsError);
export const modifierGroupSchema = group
  .extend({ id, modifiers: z.array(modifierSchema).max(MODIFIERS_PER_GROUP_MAX) })
  .refine(validBounds, boundsError);
export const modifierGroupPageSchema = pageSchema(modifierGroupSchema);
export const modifierGroupListQuerySchema = cursorQuerySchema.extend({ cursor: id.optional() });
export const updateProductModifierGroupsSchema = z
  .object({
    modifierGroupIds: z
      .array(id)
      .max(MODIFIER_GROUPS_PER_PRODUCT_MAX)
      .refine((ids) => new Set(ids).size === ids.length),
  })
  .strict();

export type Modifier = z.infer<typeof modifierSchema>;
export type ModifierGroup = z.infer<typeof modifierGroupSchema>;
export type CreateModifier = z.infer<typeof createModifierSchema>;
export type UpdateModifier = z.infer<typeof updateModifierSchema>;
export type CreateModifierGroup = z.infer<typeof createModifierGroupSchema>;
export type UpdateModifierGroup = z.infer<typeof updateModifierGroupSchema>;
export type UpdateProductModifierGroups = z.infer<typeof updateProductModifierGroupsSchema>;

export type ModifierSelectionProblem =
  | { code: 'MIN_SELECT' | 'MAX_SELECT'; groupId: string }
  | { code: 'UNKNOWN_OR_UNLINKED' | 'INACTIVE' | 'DUPLICATE'; modifierId: string };

/** Pass only groups linked to this product. Disabled groups impose no minimum. */
export function validateModifierSelection(
  groups: readonly ModifierGroup[],
  selectedModifierIds: readonly string[],
): ModifierSelectionProblem | null {
  const choices = new Map(
    groups.flatMap((group) => group.modifiers.map((item) => [item.id, { group, item }] as const)),
  );
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  for (const modifierId of selectedModifierIds) {
    const choice = choices.get(modifierId);
    if (!choice) {
      return { code: 'UNKNOWN_OR_UNLINKED', modifierId };
    }
    const { group, item } = choice;
    if (!group.isActive || !item.isActive) {
      return { code: 'INACTIVE', modifierId };
    }
    if (seen.has(modifierId)) {
      return { code: 'DUPLICATE', modifierId };
    }
    seen.add(modifierId);
    counts.set(group.id, (counts.get(group.id) ?? 0) + 1);
  }
  return checkGroupLimits(groups, counts);
}

function checkGroupLimits(
  groups: readonly ModifierGroup[],
  counts: ReadonlyMap<string, number>,
): ModifierSelectionProblem | null {
  for (const group of groups) {
    const count = counts.get(group.id) ?? 0;
    if (group.isActive && count < group.minSelect) {
      return { code: 'MIN_SELECT', groupId: group.id };
    }
    if (count > group.maxSelect) {
      return { code: 'MAX_SELECT', groupId: group.id };
    }
  }
  return null;
}
