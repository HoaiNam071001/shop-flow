import { Injectable } from '@nestjs/common';
import {
  type CreateOptionGroup,
  type OptionGroup,
  type OptionValue,
  type OptionValueInput,
  type UpdateOptionGroup,
  type UpdateOptionValue,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { type OptionGroupStore } from './option-groups.types';
import { OPTION_GROUP_INCLUDE, toOptionGroup, toOptionValue } from './products.mapper';

@Injectable()
export class OptionGroupRepository implements OptionGroupStore {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    organizationId: string,
    page: { after?: string; take: number },
  ): Promise<OptionGroup[]> {
    const rows = await this.prisma.optionGroup.findMany({
      where: { organizationId, ...(page.after ? { id: { gt: page.after } } : {}) },
      orderBy: { id: 'asc' },
      take: page.take,
      include: OPTION_GROUP_INCLUDE,
    });
    return rows.map(toOptionGroup);
  }

  async findMany(organizationId: string, ids: readonly string[]): Promise<OptionGroup[]> {
    const rows = await this.prisma.optionGroup.findMany({
      where: { organizationId, id: { in: [...ids] } },
      include: OPTION_GROUP_INCLUDE,
    });
    return rows.map(toOptionGroup);
  }

  async create(organizationId: string, input: CreateOptionGroup): Promise<OptionGroup> {
    const row = await orConflict(
      this.prisma.optionGroup.create({
        data: {
          organizationId,
          key: input.key,
          name: input.name,
          values: {
            create: input.values.map((value, sort) => ({
              key: value.key,
              label: value.label,
              sort,
            })),
          },
        },
        include: OPTION_GROUP_INCLUDE,
      }),
      'An option group with this key already exists',
    );
    return toOptionGroup(row);
  }

  async update(
    organizationId: string,
    id: string,
    input: UpdateOptionGroup,
  ): Promise<OptionGroup | null> {
    const changed = await this.prisma.optionGroup.updateMany({
      where: { id, organizationId },
      data: input,
    });
    if (changed.count === 0) {
      return null;
    }
    const [group] = await this.findMany(organizationId, [id]);
    return group ?? null;
  }

  async addValue(
    organizationId: string,
    groupId: string,
    input: OptionValueInput,
  ): Promise<OptionValue | null> {
    const group = await this.prisma.optionGroup.findFirst({
      where: { id: groupId, organizationId },
      select: { id: true },
    });
    if (!group) {
      return null;
    }
    const last = await this.prisma.optionValue.aggregate({
      where: { optionGroupId: groupId },
      _max: { sort: true },
    });
    const row = await orConflict(
      this.prisma.optionValue.create({
        data: { ...input, optionGroupId: groupId, sort: (last._max.sort ?? -1) + 1 },
      }),
      'This option group already has a value with this key',
    );
    return toOptionValue(row);
  }

  async updateValue(
    organizationId: string,
    groupId: string,
    valueId: string,
    input: UpdateOptionValue,
  ): Promise<OptionValue | null> {
    const changed = await this.prisma.optionValue.updateMany({
      where: { id: valueId, optionGroupId: groupId, optionGroup: { organizationId } },
      data: input,
    });
    if (changed.count === 0) {
      return null;
    }
    return toOptionValue(
      await this.prisma.optionValue.findUniqueOrThrow({ where: { id: valueId } }),
    );
  }
}
