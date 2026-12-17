import { HttpStatus } from '@nestjs/common';
import {
  ERROR_CODES,
  type CreateOptionGroup,
  type OptionGroup,
  type OptionValue,
  type OptionValueInput,
  type UpdateOptionGroup,
  type UpdateOptionValue,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';
import { type OptionGroupStore } from '@/modules/catalog/option-groups.types';

import { nextTestId } from './test-ids';

type Owned = OptionGroup & { organizationId: string };

const conflict = (message: string): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT });

const withoutOwner = ({ organizationId: _owner, ...group }: Owned): OptionGroup => group;

/** In-memory stand-in for the database, with the same org scoping and unique keys. */
export class MemoryOptionGroupStore implements OptionGroupStore {
  private readonly groups: Owned[] = [];

  list(organizationId: string, page: { after?: string; take: number }): Promise<OptionGroup[]> {
    return Promise.resolve(
      this.groups
        .filter((group) => group.organizationId === organizationId)
        .filter((group) => page.after === undefined || group.id > page.after)
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, page.take)
        .map(withoutOwner),
    );
  }

  findMany(organizationId: string, ids: readonly string[]): Promise<OptionGroup[]> {
    return Promise.resolve(
      this.groups
        .filter((group) => group.organizationId === organizationId && ids.includes(group.id))
        .map(withoutOwner),
    );
  }

  create(organizationId: string, input: CreateOptionGroup): Promise<OptionGroup> {
    if (this.groups.some((g) => g.organizationId === organizationId && g.key === input.key)) {
      return Promise.reject(conflict('An option group with this key already exists'));
    }
    const group: Owned = {
      id: nextTestId(),
      key: input.key,
      name: input.name,
      sort: 0,
      organizationId,
      values: input.values.map((value, sort) => ({
        id: nextTestId(),
        ...value,
        sort,
        deprecated: false,
      })),
    };
    this.groups.push(group);
    return Promise.resolve(withoutOwner(group));
  }

  update(
    organizationId: string,
    id: string,
    input: UpdateOptionGroup,
  ): Promise<OptionGroup | null> {
    const found = this.groups.find((g) => g.id === id && g.organizationId === organizationId);
    if (!found) {
      return Promise.resolve(null);
    }
    Object.assign(found, input);
    return Promise.resolve(withoutOwner(found));
  }

  addValue(
    organizationId: string,
    groupId: string,
    input: OptionValueInput,
  ): Promise<OptionValue | null> {
    const group = this.groups.find((g) => g.id === groupId && g.organizationId === organizationId);
    if (!group) {
      return Promise.resolve(null);
    }
    if (group.values.some((value) => value.key === input.key)) {
      return Promise.reject(conflict('This option group already has a value with this key'));
    }
    const value = { id: nextTestId(), ...input, sort: group.values.length, deprecated: false };
    group.values.push(value);
    return Promise.resolve(value);
  }

  updateValue(
    organizationId: string,
    groupId: string,
    valueId: string,
    input: UpdateOptionValue,
  ): Promise<OptionValue | null> {
    const group = this.groups.find((g) => g.id === groupId && g.organizationId === organizationId);
    const value = group?.values.find((candidate) => candidate.id === valueId);
    if (!value) {
      return Promise.resolve(null);
    }
    Object.assign(value, input);
    return Promise.resolve(value);
  }
}
