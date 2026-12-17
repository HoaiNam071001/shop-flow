import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  OPTION_VALUES_PER_GROUP_MAX,
  type CreateOptionGroup,
  type CursorQuery,
  type OptionGroup,
  type OptionValue,
  type OptionValueInput,
  type UpdateOptionGroup,
  type UpdateOptionValue,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { OPTION_GROUP_STORE } from './catalog.constants';
import { type OptionGroupStore } from './option-groups.types';

export type OptionGroupList = { items: OptionGroup[]; nextCursor: string | null };

const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });

@Injectable()
export class OptionGroupsService {
  constructor(@Inject(OPTION_GROUP_STORE) private readonly store: OptionGroupStore) {}

  async list(organizationId: string, query: CursorQuery): Promise<OptionGroupList> {
    const rows = await this.store.list(organizationId, {
      after: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  create(organizationId: string, input: CreateOptionGroup): Promise<OptionGroup> {
    return this.store.create(organizationId, input);
  }

  async update(organizationId: string, id: string, input: UpdateOptionGroup): Promise<OptionGroup> {
    const updated = await this.store.update(organizationId, id, input);
    if (!updated) {
      throw notFound('Option group');
    }
    return updated;
  }

  async addValue(
    organizationId: string,
    groupId: string,
    input: OptionValueInput,
  ): Promise<OptionValue> {
    const [group] = await this.store.findMany(organizationId, [groupId]);
    if (!group) {
      throw notFound('Option group');
    }
    if (group.values.length >= OPTION_VALUES_PER_GROUP_MAX) {
      throw new AppError(ERROR_CODES.CONFLICT, 'Too many values in this option group', {
        status: HttpStatus.CONFLICT,
      });
    }
    const added = await this.store.addValue(organizationId, groupId, input);
    if (!added) {
      throw notFound('Option group');
    }
    return added;
  }

  async updateValue(
    organizationId: string,
    groupId: string,
    valueId: string,
    input: UpdateOptionValue,
  ): Promise<OptionValue> {
    const updated = await this.store.updateValue(organizationId, groupId, valueId, input);
    if (!updated) {
      throw notFound('Option value');
    }
    return updated;
  }
}
