import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  ERROR_CODES,
  type CreateModifierGroup,
  type CursorQuery,
  type ModifierGroup,
  type Modifier,
  type CreateModifier,
  type UpdateModifierGroup,
  type UpdateModifier,
} from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

import { MODIFIER_GROUP_STORE } from './catalog.constants';
import { type ModifierGroupStore } from './modifier-groups.types';

export type ModifierGroupList = { items: ModifierGroup[]; nextCursor: string | null };

const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });

@Injectable()
export class ModifierGroupsService {
  constructor(@Inject(MODIFIER_GROUP_STORE) private readonly store: ModifierGroupStore) {}

  async list(organizationId: string, query: CursorQuery): Promise<ModifierGroupList> {
    const rows = await this.store.list(organizationId, {
      after: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  create(organizationId: string, input: CreateModifierGroup): Promise<ModifierGroup> {
    return this.store.create(organizationId, input);
  }

  async update(
    organizationId: string,
    id: string,
    input: UpdateModifierGroup,
  ): Promise<ModifierGroup> {
    const updated = await this.store.update(organizationId, id, input);
    if (updated === 'invalid') {
      throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Invalid selection limits', {
        status: HttpStatus.BAD_REQUEST,
      });
    }
    if (!updated) {
      throw notFound('Modifier group');
    }
    return updated;
  }

  async addModifier(
    organizationId: string,
    groupId: string,
    input: CreateModifier,
  ): Promise<Modifier> {
    const added = await this.store.addModifier(organizationId, groupId, input);
    if (added === 'full') {
      throw new AppError(ERROR_CODES.CONFLICT, 'Too many modifiers', {
        status: HttpStatus.CONFLICT,
      });
    }
    if (!added) {
      throw notFound('Modifier group');
    }
    return added;
  }

  async updateModifier(
    organizationId: string,
    groupId: string,
    modifierId: string,
    input: UpdateModifier,
  ): Promise<Modifier> {
    const updated = await this.store.updateModifier(organizationId, groupId, modifierId, input);
    if (!updated) {
      throw notFound('Modifier');
    }
    return updated;
  }
}
