import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { type LoginUser } from './auth.types';

/** Anything that can run a raw query: the Prisma client or a transaction. */
export type RawQueryDb = Pick<Prisma.TransactionClient, '$queryRaw'>;

const rowSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  password_hash: z.string(),
  status: z.enum(['active', 'locked']),
});

/**
 * Finds a live user by email, ignoring case. Uses `lower(email) = lower($1)` on purpose.
 * Prisma's `mode: 'insensitive'` compiles to `ILIKE` without escaping, so `_` and `%` in an
 * address act as wildcards and can match somebody else's account.
 */
export async function findUserByEmail(
  db: RawQueryDb,
  email: string,
  organizationId?: string,
): Promise<LoginUser | null> {
  const inOrganization =
    organizationId === undefined
      ? Prisma.empty
      : Prisma.sql`AND organization_id = ${organizationId}::uuid`;
  const rows = await db.$queryRaw`
    SELECT id::text, organization_id::text, password_hash, status::text
    FROM users
    WHERE lower(email) = lower(${email}) AND deleted_at IS NULL ${inOrganization}
    LIMIT 1`;
  const row = z.array(rowSchema).parse(rows)[0];
  return row
    ? {
        id: row.id,
        organizationId: row.organization_id,
        passwordHash: row.password_hash,
        status: row.status,
      }
    : null;
}
