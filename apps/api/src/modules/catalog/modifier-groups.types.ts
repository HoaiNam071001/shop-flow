import {
  type CreateModifierGroup,
  type ModifierGroup,
  type Modifier,
  type CreateModifier,
  type UpdateModifierGroup,
  type UpdateModifier,
} from '@shopflow/contracts';

/** Modifier groups of one organization. */
export type ModifierGroupStore = {
  list(organizationId: string, page: { after?: string; take: number }): Promise<ModifierGroup[]>;
  /** The groups with these ids; ids that do not exist in the organization are simply missing. */
  findMany(organizationId: string, ids: readonly string[]): Promise<ModifierGroup[]>;
  create(organizationId: string, input: CreateModifierGroup): Promise<ModifierGroup>;
  update(
    organizationId: string,
    id: string,
    input: UpdateModifierGroup,
  ): Promise<ModifierGroup | 'invalid' | null>;
  addModifier(
    organizationId: string,
    groupId: string,
    input: CreateModifier,
  ): Promise<Modifier | 'full' | null>;
  updateModifier(
    organizationId: string,
    groupId: string,
    modifierId: string,
    input: UpdateModifier,
  ): Promise<Modifier | null>;
};
