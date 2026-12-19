import {
  createModifierGroupSchema,
  createModifierSchema,
  modifierGroupSchema,
  modifierSchema,
  updateModifierGroupSchema,
  updateModifierSchema,
  type CreateModifier,
  type CreateModifierGroup,
  type Modifier,
  type ModifierGroup,
  type UpdateModifier,
  type UpdateModifierGroup,
} from '@shopflow/contracts';

import { patchJson, postJson } from '@/lib/api-client';
import { MODIFIER_GROUPS_PATH } from '@/lib/catalog-api';

function modifiersPath(groupId: string): string {
  return `${MODIFIER_GROUPS_PATH}/${groupId}/modifiers`;
}

export function createGroup(token: string, input: CreateModifierGroup): Promise<ModifierGroup> {
  const body = createModifierGroupSchema.parse(input);
  return postJson(MODIFIER_GROUPS_PATH, modifierGroupSchema, { token, body });
}

export function patchGroup(
  token: string,
  id: string,
  input: UpdateModifierGroup,
): Promise<ModifierGroup> {
  const body = updateModifierGroupSchema.parse(input);
  return patchJson(`${MODIFIER_GROUPS_PATH}/${id}`, modifierGroupSchema, { token, body });
}

export function addModifier(
  token: string,
  groupId: string,
  input: CreateModifier,
): Promise<Modifier> {
  const body = createModifierSchema.parse(input);
  return postJson(modifiersPath(groupId), modifierSchema, { token, body });
}

export function patchModifier(
  token: string,
  groupId: string,
  id: string,
  input: UpdateModifier,
): Promise<Modifier> {
  const body = updateModifierSchema.parse(input);
  return patchJson(`${modifiersPath(groupId)}/${id}`, modifierSchema, { token, body });
}
