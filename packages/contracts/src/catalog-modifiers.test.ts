import { expect, it } from 'vitest';

import {
  createModifierGroupSchema,
  createModifierSchema,
  updateModifierGroupSchema,
  updateModifierSchema,
  updateProductModifierGroupsSchema,
  validateModifierSelection,
  modifierGroupSchema,
  MODIFIERS_PER_GROUP_MAX,
  MODIFIER_GROUPS_PER_PRODUCT_MAX,
} from './index';
const id = (n: number): string => '0198a000-0000-7000-8000-' + String(n).padStart(12, '0');
const item = { id: id(1), name: 'Ice', priceDelta: 0, isActive: true, sort: 0 };
const group = {
  name: 'Extras',
  id: id(2),
  minSelect: 1,
  maxSelect: 1,
  isActive: true,
  sort: 0,
  modifiers: [item, { ...item, id: id(3) }, { ...item, id: id(4), isActive: false }],
};
it('checks per-group selection limits independently', () => {
  expect(validateModifierSelection([group], [item.id])).toBeNull();
  expect(
    validateModifierSelection([group, { ...group, id: id(5), modifiers: [] }], [item.id]),
  ).toEqual({ code: 'MIN_SELECT', groupId: id(5) });
  expect(validateModifierSelection([group], [item.id, id(3)])?.code).toBe('MAX_SELECT');
  expect(validateModifierSelection([group], [item.id, item.id])?.code).toBe('DUPLICATE');
});
it('rejects inactive, unknown and unlinked choices', () => {
  const inactive = { ...group, isActive: false };
  expect(validateModifierSelection([inactive], [])).toBeNull();
  expect(validateModifierSelection([inactive], [item.id])?.code).toBe('INACTIVE');
  expect(validateModifierSelection([group], [id(4)])?.code).toBe('INACTIVE');
  expect(validateModifierSelection([group], [id(99)])?.code).toBe('UNKNOWN_OR_UNLINKED');
  expect(validateModifierSelection([], [item.id])?.code).toBe('UNKNOWN_OR_UNLINKED');
});
it('validates writes strictly and strips extra response fields', () => {
  expect(modifierGroupSchema.parse({ ...group, internal: true })).toEqual(group);
  expect(createModifierGroupSchema.safeParse(group).success).toBe(false);
  expect(updateModifierSchema.safeParse({ id: item.id }).success).toBe(false);
  expect(updateModifierGroupSchema.safeParse({ minSelect: 2, maxSelect: 1 }).success).toBe(false);
  expect(
    createModifierGroupSchema.safeParse({
      name: 'A',
      modifiers: Array.from({ length: MODIFIERS_PER_GROUP_MAX + 1 }, () => ({
        name: 'Ice',
        priceDelta: 0,
      })),
    }).success,
  ).toBe(false);
});
it.each([-1, 1.5])('rejects price delta %s', (priceDelta) => {
  expect(createModifierSchema.safeParse({ name: 'Ice', priceDelta }).success).toBe(false);
});
it('accepts ordered unique links up to the limit', () => {
  const modifierGroupIds = Array.from({ length: MODIFIER_GROUPS_PER_PRODUCT_MAX }, (_, i) => id(i));
  expect(updateProductModifierGroupsSchema.parse({ modifierGroupIds })).toEqual({
    modifierGroupIds,
  });
  expect(
    updateProductModifierGroupsSchema.safeParse({ modifierGroupIds: [...modifierGroupIds, id(99)] })
      .success,
  ).toBe(false);
  expect(
    updateProductModifierGroupsSchema.safeParse({ modifierGroupIds: [item.id, item.id] }).success,
  ).toBe(false);
});
