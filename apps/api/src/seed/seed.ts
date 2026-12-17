import { type Prisma, type PrismaClient } from '@prisma/client';
import { PERMISSIONS } from '@shopflow/contracts';

import { findUserByEmail } from '@/modules/auth/user-lookup';

import { resolveRolePermissions } from './resolve-roles';
import { OWNER_ROLE_KEY, ROLE_DEFINITIONS } from './role-definitions';

export type SeedInput = {
  organizationName: string;
  branchCode: string;
  branchName: string;
  ownerEmail: string;
  ownerName: string;
  /** Already hashed. The seed never sees the plain password. */
  ownerPasswordHash: string;
};

export type SeedResult = {
  organizationId: string;
  branchId: string;
  ownerUserId: string;
  ownerCreated: boolean;
};

type Tx = Prisma.TransactionClient;

type PermissionIndex = {
  ids: Map<string, string>;
  /** Keys this run inserted for the first time. Only these are handed to existing roles. */
  newKeys: Set<string>;
};

async function ensurePermissions(tx: Tx): Promise<PermissionIndex> {
  const known = new Set(
    (await tx.permission.findMany({ select: { key: true } })).map((p) => p.key),
  );
  const wanted = Object.values(PERMISSIONS);
  await tx.permission.createMany({
    data: wanted.map((key) => ({ key })),
    skipDuplicates: true,
  });
  const rows = await tx.permission.findMany({ select: { id: true, key: true } });
  return {
    ids: new Map(rows.map((row) => [row.key, row.id])),
    newKeys: new Set(wanted.filter((key) => !known.has(key))),
  };
}

async function ensureOrganization(tx: Tx, name: string): Promise<string> {
  // One organization for now (docs: no multi-tenant yet), so the first one is the one.
  const existing = await tx.organization.findFirst({ select: { id: true } });
  if (existing) {
    return existing.id;
  }
  return (await tx.organization.create({ data: { name }, select: { id: true } })).id;
}

async function ensureBranch(tx: Tx, organizationId: string, input: SeedInput): Promise<string> {
  const branch = await tx.branch.upsert({
    where: { organizationId_code: { organizationId, code: input.branchCode } },
    update: {},
    create: { organizationId, code: input.branchCode, name: input.branchName },
    select: { id: true },
  });
  return branch.id;
}

/**
 * Creates the default roles and links their permissions, and never takes anything away.
 *
 * A role that already exists is NOT given its default permissions again: an admin may have
 * removed one on purpose (say `order.discount` from cashiers), and a deploy must not bring it
 * back. An existing role only receives permissions that are brand new in this run, so adding a
 * permission to `ROLE_DEFINITIONS` still reaches roles that already exist.
 */
async function ensureRoles(
  tx: Tx,
  organizationId: string,
  permissions: PermissionIndex,
): Promise<Map<string, string>> {
  const permissionsByRole = resolveRolePermissions(ROLE_DEFINITIONS);
  const roleIds = new Map<string, string>();
  for (const definition of ROLE_DEFINITIONS) {
    const where = { organizationId_key: { organizationId, key: definition.key } };
    const existing = await tx.role.findUnique({ where, select: { id: true } });
    const role =
      existing ??
      (await tx.role.create({
        data: { organizationId, key: definition.key, name: definition.name, isSystem: true },
        select: { id: true },
      }));
    roleIds.set(definition.key, role.id);
    const data = (permissionsByRole.get(definition.key) ?? []).flatMap((key) => {
      const permissionId = permissions.ids.get(key);
      const grant = existing === null || permissions.newKeys.has(key);
      return permissionId && grant ? [{ roleId: role.id, permissionId }] : [];
    });
    await tx.rolePermission.createMany({ data, skipDuplicates: true });
  }
  return roleIds;
}

/** Creates the bootstrap owner once. An existing account (and its password) is left alone. */
async function ensureOwner(
  tx: Tx,
  organizationId: string,
  input: SeedInput,
): Promise<{ id: string; created: boolean }> {
  const existing = await findUserByEmail(tx, input.ownerEmail, organizationId);
  if (existing) {
    return { id: existing.id, created: false };
  }
  const user = await tx.user.create({
    data: {
      organizationId,
      email: input.ownerEmail,
      displayName: input.ownerName,
      passwordHash: input.ownerPasswordHash,
    },
    select: { id: true },
  });
  return { id: user.id, created: true };
}

async function ensureOwnerRole(tx: Tx, userId: string, roleId: string): Promise<void> {
  // branchId null = whole organization.
  const granted = await tx.userRole.findFirst({ where: { userId, roleId, branchId: null } });
  if (!granted) {
    await tx.userRole.create({ data: { userId, roleId, branchId: null } });
  }
}

/** Idempotent: safe to run on every deploy. All steps commit together or not at all. */
export function seedDatabase(db: PrismaClient, input: SeedInput): Promise<SeedResult> {
  return db.$transaction(async (tx) => {
    const permissions = await ensurePermissions(tx);
    const organizationId = await ensureOrganization(tx, input.organizationName);
    const branchId = await ensureBranch(tx, organizationId, input);
    const roleIds = await ensureRoles(tx, organizationId, permissions);
    const owner = await ensureOwner(tx, organizationId, input);
    const ownerRoleId = roleIds.get(OWNER_ROLE_KEY);
    if (!ownerRoleId) {
      throw new Error(`Seed data has no "${OWNER_ROLE_KEY}" role`);
    }
    await ensureOwnerRole(tx, owner.id, ownerRoleId);
    return { organizationId, branchId, ownerUserId: owner.id, ownerCreated: owner.created };
  });
}
