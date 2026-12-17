import { type Prisma, type PrismaClient } from '@prisma/client';
import { PERMISSIONS } from '@shopflow/contracts';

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

async function ensurePermissions(tx: Tx): Promise<Map<string, string>> {
  await tx.permission.createMany({
    data: Object.values(PERMISSIONS).map((key) => ({ key })),
    skipDuplicates: true,
  });
  const rows = await tx.permission.findMany({ select: { id: true, key: true } });
  return new Map(rows.map((row) => [row.key, row.id]));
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
 * Creates the default roles and links their permissions. It only ever ADDS: a role an admin
 * edited keeps its edits, and re-running the seed never removes a permission.
 */
async function ensureRoles(
  tx: Tx,
  organizationId: string,
  permissionIds: Map<string, string>,
): Promise<Map<string, string>> {
  const permissionsByRole = resolveRolePermissions(ROLE_DEFINITIONS);
  const roleIds = new Map<string, string>();
  for (const definition of ROLE_DEFINITIONS) {
    const role = await tx.role.upsert({
      where: { organizationId_key: { organizationId, key: definition.key } },
      update: {},
      create: { organizationId, key: definition.key, name: definition.name, isSystem: true },
      select: { id: true },
    });
    roleIds.set(definition.key, role.id);
    const data = (permissionsByRole.get(definition.key) ?? []).flatMap((key) => {
      const permissionId = permissionIds.get(key);
      return permissionId ? [{ roleId: role.id, permissionId }] : [];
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
  const existing = await tx.user.findFirst({
    where: {
      organizationId,
      email: { equals: input.ownerEmail, mode: 'insensitive' },
      deletedAt: null,
    },
    select: { id: true },
  });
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
    const permissionIds = await ensurePermissions(tx);
    const organizationId = await ensureOrganization(tx, input.organizationName);
    const branchId = await ensureBranch(tx, organizationId, input);
    const roleIds = await ensureRoles(tx, organizationId, permissionIds);
    const owner = await ensureOwner(tx, organizationId, input);
    const ownerRoleId = roleIds.get(OWNER_ROLE_KEY);
    if (!ownerRoleId) {
      throw new Error(`Seed data has no "${OWNER_ROLE_KEY}" role`);
    }
    await ensureOwnerRole(tx, owner.id, ownerRoleId);
    return { organizationId, branchId, ownerUserId: owner.id, ownerCreated: owner.created };
  });
}
