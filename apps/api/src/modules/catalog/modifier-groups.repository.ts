import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  type CreateModifierGroup,
  MODIFIERS_PER_GROUP_MAX,
  type ModifierGroup,
  type Modifier,
  type CreateModifier,
  type UpdateModifierGroup,
  type UpdateModifier,
} from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import {
  nextModifierSort,
  modifierGroupInclude,
  toModifierGroup,
  toModifier,
} from './modifier-groups.mapper';
import { type ModifierGroupStore } from './modifier-groups.types';

@Injectable()
export class ModifierGroupRepository implements ModifierGroupStore {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    organizationId: string,
    page: { after?: string; take: number },
  ): Promise<ModifierGroup[]> {
    const rows = await this.prisma.modifierGroup.findMany({
      where: { organizationId, ...(page.after ? { id: { gt: page.after } } : {}) },
      orderBy: { id: 'asc' },
      take: page.take,
      include: modifierGroupInclude(organizationId),
    });
    return rows.map(toModifierGroup);
  }

  async findMany(organizationId: string, ids: readonly string[]): Promise<ModifierGroup[]> {
    const rows = await this.prisma.modifierGroup.findMany({
      where: { organizationId, id: { in: [...ids] } },
      include: modifierGroupInclude(organizationId),
    });
    return rows.map(toModifierGroup);
  }

  async create(organizationId: string, input: CreateModifierGroup): Promise<ModifierGroup> {
    const { modifiers, ...fields } = input;
    const row = await this.prisma.modifierGroup.create({
      data: {
        ...fields,
        organizationId,
        modifiers: {
          create: modifiers.map((item, index) => ({
            ...item,
            organizationId,
            sort: item.sort ?? index,
          })),
        },
      },
      include: modifierGroupInclude(organizationId),
    });
    return toModifierGroup(row);
  }

  async update(
    organizationId: string,
    id: string,
    input: UpdateModifierGroup,
  ): Promise<ModifierGroup | 'invalid' | null> {
    return this.prisma.$transaction(async (tx) => {
      const where = { organizationId, id };
      const group = await lockGroup(tx, where);
      if (!group) {
        return null;
      }
      if ((input.minSelect ?? group.minSelect) > (input.maxSelect ?? group.maxSelect)) {
        return 'invalid';
      }
      return toModifierGroup(
        await tx.modifierGroup.update({
          where,
          data: input,
          include: modifierGroupInclude(organizationId),
        }),
      );
    });
  }

  async addModifier(
    organizationId: string,
    modifierGroupId: string,
    input: CreateModifier,
  ): Promise<Modifier | 'full' | null> {
    return this.prisma.$transaction(async (tx) => {
      const group = await lockGroup(tx, { organizationId, id: modifierGroupId });
      if (!group) {
        return null;
      }
      const stats = await tx.modifier.aggregate({
        where: { organizationId, modifierGroupId },
        _count: true,
        _max: { sort: true },
      });
      if (stats._count >= MODIFIERS_PER_GROUP_MAX) {
        return 'full';
      }
      const sort = input.sort ?? nextModifierSort(stats._max.sort);
      return toModifier(
        await tx.modifier.create({ data: { ...input, organizationId, modifierGroupId, sort } }),
      );
    });
  }

  async updateModifier(
    organizationId: string,
    modifierGroupId: string,
    id: string,
    input: UpdateModifier,
  ): Promise<Modifier | null> {
    const where = { id, organizationId, modifierGroupId, modifierGroup: { organizationId } };
    const found = await this.prisma.modifier.findFirst({ where });
    if (!found) {
      return null;
    }
    return toModifier(await this.prisma.modifier.update({ where, data: input }));
  }
}

// Serialize capacity checks and partial bounds changes on the parent row.
async function lockGroup(
  tx: Prisma.TransactionClient,
  where: { organizationId: string; id: string },
) {
  const rows = await tx.$queryRaw<
    { minSelect: number; maxSelect: number }[]
  >`SELECT min_select AS "minSelect", max_select AS "maxSelect"
 FROM modifier_groups WHERE organization_id = ${where.organizationId}::uuid AND id = ${where.id}::uuid FOR UPDATE`;
  return rows[0];
}
