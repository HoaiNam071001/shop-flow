import {
  MODIFIERS_PER_GROUP_MAX,
  type CreateModifierGroup,
  type ModifierGroup,
  type Modifier,
  type CreateModifier,
  type UpdateModifierGroup,
  type UpdateModifier,
} from '@shopflow/contracts';

import { nextModifierSort } from '@/modules/catalog/modifier-groups.mapper';
import { type ModifierGroupStore } from '@/modules/catalog/modifier-groups.types';

import { nextTestId } from './test-ids';

type Owned = ModifierGroup & { organizationId: string };

const withoutOwner = ({ organizationId: _owner, ...group }: Owned): ModifierGroup => group;

/** In-memory stand-in for the database, with the same org scoping and ordering. */
export class MemoryModifierGroupStore implements ModifierGroupStore {
  private readonly groups: Owned[] = [];

  list(organizationId: string, page: { after?: string; take: number }): Promise<ModifierGroup[]> {
    return Promise.resolve(
      this.groups
        .filter((group) => group.organizationId === organizationId)
        .filter((group) => page.after === undefined || group.id > page.after)
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, page.take)
        .map(withoutOwner),
    );
  }

  findMany(organizationId: string, ids: readonly string[]): Promise<ModifierGroup[]> {
    return Promise.resolve(
      this.groups
        .filter((group) => group.organizationId === organizationId && ids.includes(group.id))
        .map(withoutOwner),
    );
  }

  create(organizationId: string, input: CreateModifierGroup): Promise<ModifierGroup> {
    const group: Owned = {
      ...input,
      id: nextTestId(),
      organizationId,
      modifiers: input.modifiers.map((item, index) => ({
        ...item,
        id: nextTestId(),
        sort: item.sort ?? index,
      })),
    };
    group.modifiers.sort(bySort);
    this.groups.push(group);
    return Promise.resolve(withoutOwner(group));
  }

  update(
    organizationId: string,
    id: string,
    input: UpdateModifierGroup,
  ): Promise<ModifierGroup | 'invalid' | null> {
    const found = this.groups.find((g) => g.id === id && g.organizationId === organizationId);
    if (!found) {
      return Promise.resolve(null);
    }
    if ((input.minSelect ?? found.minSelect) > (input.maxSelect ?? found.maxSelect)) {
      return Promise.resolve('invalid');
    }
    Object.assign(found, input);
    return Promise.resolve(withoutOwner(found));
  }

  addModifier(
    organizationId: string,
    groupId: string,
    input: CreateModifier,
  ): Promise<Modifier | 'full' | null> {
    const group = this.groups.find((g) => g.id === groupId && g.organizationId === organizationId);
    if (!group) {
      return Promise.resolve(null);
    }
    if (group.modifiers.length >= MODIFIERS_PER_GROUP_MAX) {
      return Promise.resolve('full');
    }
    const value = {
      ...input,
      id: nextTestId(),
      sort: input.sort ?? nextModifierSort(group.modifiers.at(-1)?.sort ?? null),
    };
    group.modifiers.push(value);
    group.modifiers.sort(bySort);
    return Promise.resolve(value);
  }

  updateModifier(
    organizationId: string,
    groupId: string,
    modifierId: string,
    input: UpdateModifier,
  ): Promise<Modifier | null> {
    const group = this.groups.find((g) => g.id === groupId && g.organizationId === organizationId);
    const value = group?.modifiers.find((candidate) => candidate.id === modifierId);
    if (!value) {
      return Promise.resolve(null);
    }
    Object.assign(value, input);
    group?.modifiers.sort(bySort);
    return Promise.resolve(value);
  }
}

function bySort(a: Modifier, b: Modifier): number {
  return a.sort - b.sort || a.id.localeCompare(b.id);
}
