import { Injectable } from '@nestjs/common';
import { type Prisma } from '@prisma/client';
import { permissionKeySchema, type PermissionKey } from '@shopflow/contracts';

import { PrismaService } from '@/prisma/prisma.service';

import { unknownPermission } from './role-errors';
import { RoleStore, type NewRole, type RolePatch, type RoleRecord } from './roles.types';

const SELECT = {
  id: true,
  key: true,
  name: true,
  isSystem: true,
  rolePermissions: { select: { permission: { select: { key: true } } } },
} satisfies Prisma.RoleSelect;

type Row = Prisma.RoleGetPayload<{ select: typeof SELECT }>;

/** A key this build does not know is ignored, as in the auth context: never granted. */
function knownKeys(row: Row): PermissionKey[] {
  return row.rolePermissions.flatMap((link) => {
    const parsed = permissionKeySchema.safeParse(link.permission.key);
    return parsed.success ? [parsed.data] : [];
  });
}

@Injectable()
export class RolesRepository extends RoleStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async list(
    organizationId: string,
    afterId: string | undefined,
    take: number,
  ): Promise<RoleRecord[]> {
    const rows = await this.prisma.role.findMany({
      where: { organizationId, ...(afterId === undefined ? {} : { id: { gt: afterId } }) },
      select: SELECT,
      orderBy: { id: 'asc' },
      take,
    });
    return this.withCounts(organizationId, rows);
  }

  async find(organizationId: string, id: string): Promise<RoleRecord | undefined> {
    const row = await this.prisma.role.findFirst({ where: { organizationId, id }, select: SELECT });
    return row ? (await this.withCounts(organizationId, [row]))[0] : undefined;
  }

  names(organizationId: string): Promise<{ id: string; name: string }[]> {
    return this.prisma.role.findMany({
      where: { organizationId },
      select: { id: true, name: true },
    });
  }

  async create(organizationId: string, role: NewRole): Promise<RoleRecord> {
    const permissionIds = await this.permissionIds(role.permissions);
    const row = await this.prisma.role.create({
      data: {
        organizationId,
        key: role.key,
        name: role.name,
        rolePermissions: { create: permissionIds.map((permissionId) => ({ permissionId })) },
      },
      select: SELECT,
    });
    return {
      id: row.id,
      key: row.key,
      name: row.name,
      isSystem: row.isSystem,
      userCount: 0,
      permissions: knownKeys(row),
    };
  }

  async update(organizationId: string, id: string, patch: RolePatch): Promise<RoleRecord> {
    const permissionIds = patch.permissions
      ? await this.permissionIds(patch.permissions)
      : undefined;
    await this.prisma.$transaction(async (tx) => {
      if (patch.name !== undefined) {
        await tx.role.update({ where: { id, organizationId }, data: { name: patch.name } });
      }
      if (permissionIds) {
        await tx.rolePermission.deleteMany({ where: { roleId: id, role: { organizationId } } });
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId: id, permissionId })),
        });
      }
    });
    const updated = await this.find(organizationId, id);
    if (!updated) {
      throw new Error('Role vanished during update');
    }
    return updated;
  }

  async remove(organizationId: string, id: string): Promise<void> {
    await this.prisma.role.delete({ where: { id, organizationId } });
  }

  /** People per role: a person holding a role in two branches counts once. */
  private async withCounts(organizationId: string, rows: Row[]): Promise<RoleRecord[]> {
    const links = await this.prisma.userRole.findMany({
      where: { roleId: { in: rows.map((row) => row.id) }, role: { organizationId } },
      select: { roleId: true, userId: true },
    });
    return rows.map((row) => ({
      id: row.id,
      key: row.key,
      name: row.name,
      isSystem: row.isSystem,
      userCount: new Set(links.filter((link) => link.roleId === row.id).map((link) => link.userId))
        .size,
      permissions: knownKeys(row),
    }));
  }

  private async permissionIds(keys: readonly PermissionKey[]): Promise<string[]> {
    const unique = [...new Set(keys)];
    const rows = await this.prisma.permission.findMany({
      where: { key: { in: unique } },
      select: { id: true },
    });
    if (rows.length !== unique.length) {
      throw unknownPermission();
    }
    return rows.map((row) => row.id);
  }
}
