import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { type Staff, type StaffStatus } from '@shopflow/contracts';

import { findUserByEmail } from '@/modules/auth/user-lookup';
import { PrismaService } from '@/prisma/prisma.service';
import { OWNER_ROLE_KEY } from '@/seed/role-definitions';

import { StaffStore, type NewStaff, type StaffFilter, type StaffPatch } from './staff.types';

const SELECT = {
  id: true,
  displayName: true,
  email: true,
  status: true,
  userRoles: {
    select: {
      roleId: true,
      branchId: true,
      role: { select: { name: true } },
      branch: { select: { name: true } },
    },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.UserSelect;

type Row = Prisma.UserGetPayload<{ select: typeof SELECT }>;

function toStaff(row: Row): Staff {
  return {
    id: row.id,
    name: row.displayName,
    email: row.email,
    status: row.status,
    grants: row.userRoles.map((link) => ({
      roleId: link.roleId,
      roleName: link.role.name,
      branchId: link.branchId,
      branchName: link.branch?.name ?? null,
    })),
  };
}

function where(filter: StaffFilter): Prisma.UserWhereInput {
  const status = filter.status === 'all' ? {} : { status: filter.status };
  const branch =
    filter.branchId === undefined
      ? {}
      : { userRoles: { some: { OR: [{ branchId: filter.branchId }, { branchId: null }] } } };
  const search = filter.q
    ? {
        OR: [
          { displayName: { contains: filter.q, mode: 'insensitive' as const } },
          { email: { contains: filter.q, mode: 'insensitive' as const } },
        ],
      }
    : {};
  return {
    organizationId: filter.organizationId,
    deletedAt: null,
    ...status,
    ...branch,
    ...search,
    ...(filter.afterId === undefined ? {} : { id: { gt: filter.afterId } }),
  };
}

@Injectable()
export class StaffRepository extends StaffStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async list(filter: StaffFilter): Promise<Staff[]> {
    const rows = await this.prisma.user.findMany({
      where: where(filter),
      select: SELECT,
      orderBy: { id: 'asc' },
      take: filter.take,
    });
    return rows.map(toStaff);
  }

  async find(organizationId: string, id: string): Promise<Staff | undefined> {
    const row = await this.prisma.user.findFirst({
      where: { organizationId, id, deletedAt: null },
      select: SELECT,
    });
    return row ? toStaff(row) : undefined;
  }

  async findByEmail(organizationId: string, email: string): Promise<Staff | undefined> {
    const found = await findUserByEmail(this.prisma, email, organizationId);
    return found ? this.find(organizationId, found.id) : undefined;
  }

  async create(organizationId: string, input: NewStaff): Promise<Staff> {
    const row = await this.prisma.user.create({
      data: {
        organizationId,
        email: input.email,
        displayName: input.name,
        passwordHash: input.passwordHash,
        userRoles: { create: input.grants.map((grant) => ({ ...grant })) },
      },
      select: SELECT,
    });
    return toStaff(row);
  }

  async update(organizationId: string, id: string, patch: StaffPatch): Promise<Staff> {
    await this.prisma.$transaction(async (tx) => {
      if (patch.name !== undefined) {
        await tx.user.update({ where: { id, organizationId }, data: { displayName: patch.name } });
      }
      if (patch.grants) {
        await tx.userRole.deleteMany({ where: { userId: id, user: { organizationId } } });
        await tx.userRole.createMany({
          data: patch.grants.map((grant) => ({ userId: id, ...grant })),
        });
      }
    });
    return this.require(organizationId, id);
  }

  async setStatus(organizationId: string, id: string, status: StaffStatus): Promise<Staff> {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id, organizationId }, data: { status } });
      if (status === 'locked') {
        await this.endSessions(tx, id);
      }
    });
    return this.require(organizationId, id);
  }

  async setPassword(organizationId: string, id: string, passwordHash: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id, organizationId }, data: { passwordHash } });
      await this.endSessions(tx, id);
    });
  }

  async ownerRoleId(organizationId: string): Promise<string | undefined> {
    const role = await this.prisma.role.findFirst({
      where: { organizationId, key: OWNER_ROLE_KEY },
      select: { id: true },
    });
    return role?.id;
  }

  countOtherOwners(organizationId: string, exceptId: string): Promise<number> {
    return this.prisma.user.count({
      where: {
        organizationId,
        deletedAt: null,
        status: 'active',
        id: { not: exceptId },
        userRoles: { some: { branchId: null, role: { key: OWNER_ROLE_KEY } } },
      },
    });
  }

  async countUnknownRefs(
    organizationId: string,
    refs: { roleIds: readonly string[]; branchIds: readonly string[] },
  ): Promise<number> {
    const roleIds = [...new Set(refs.roleIds)];
    const branchIds = [...new Set(refs.branchIds)];
    const [roles, branches] = await Promise.all([
      this.prisma.role.count({ where: { organizationId, id: { in: roleIds } } }),
      this.prisma.branch.count({ where: { organizationId, id: { in: branchIds } } }),
    ]);
    return roleIds.length - roles + (branchIds.length - branches);
  }

  private async require(organizationId: string, id: string): Promise<Staff> {
    const staff = await this.find(organizationId, id);
    if (!staff) {
      throw new Error('Account vanished during update');
    }
    return staff;
  }

  private async endSessions(tx: Prisma.TransactionClient, userId: string): Promise<void> {
    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
