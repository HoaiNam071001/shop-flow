import { Prisma } from '@prisma/client';
import { COMMON_PRICE_SCOPE, type PriceBookStatus } from '@shopflow/contracts';

import { type PriceListFilter } from './prices.types';
import { nameSearchSql } from './product-search';

export function visibleBooksSql(branches?: readonly string[]): Prisma.Sql {
  if (branches === undefined) {
    return Prisma.empty;
  }
  const ids = branches.map((id) => Prisma.sql`${id}::uuid`);
  return ids.length
    ? Prisma.sql`AND (b.branch_id IS NULL OR b.branch_id IN (${Prisma.join(ids)}))`
    : Prisma.sql`AND b.branch_id IS NULL`;
}

function statusSql(now: Date, status?: PriceBookStatus): Prisma.Sql {
  const started = Prisma.sql`(b.valid_from IS NULL OR b.valid_from <= ${now})`;
  const current = Prisma.sql`(b.valid_to IS NULL OR ${now} < b.valid_to)`;
  switch (status) {
    case 'off':
      return Prisma.sql`AND NOT b.is_active`;
    case 'upcoming':
      return Prisma.sql`AND b.is_active AND NOT ${started}`;
    case 'expired':
      return Prisma.sql`AND b.is_active AND ${started} AND NOT ${current}`;
    case 'active':
      return Prisma.sql`AND b.is_active AND ${started} AND ${current}`;
    case undefined:
      return Prisma.empty;
  }
}

export function bookFilters(organizationId: string, filter: PriceListFilter): Prisma.Sql {
  const {
    branches,
    now,
    page: { q, branchId, status },
  } = filter;
  let branch = Prisma.empty;
  if (branchId === COMMON_PRICE_SCOPE) {
    branch = Prisma.sql`AND b.branch_id IS NULL`;
  } else if (branchId !== undefined) {
    branch = Prisma.sql`AND b.branch_id = ${branchId}::uuid`;
  }
  const name =
    q === undefined ? Prisma.empty : Prisma.sql`AND ${nameSearchSql(Prisma.sql`b.name`, q)}`;
  return Prisma.sql`b.organization_id = ${organizationId}::uuid
    ${visibleBooksSql(branches)} ${branch} ${name} ${statusSql(now, status)}`;
}

export const PRICE_LIST_COLUMNS = Prisma.sql`b.id, b.name, b.branch_id AS "branchId", b.priority,
  b.valid_from AS "validFrom", b.valid_to AS "validTo", b.is_active AS "isActive"`;

export const PRICE_CONFLICT_JOIN = Prisma.sql`LEFT JOIN LATERAL (
  SELECT other.id, other.name, v.sku
  FROM price_books AS other
  JOIN price_book_items AS theirs ON theirs.price_book_id = other.id
    AND theirs.organization_id = other.organization_id
  JOIN price_book_items AS ours ON ours.price_book_id = b.id
    AND ours.variant_id = theirs.variant_id AND ours.organization_id = b.organization_id
  JOIN product_variants AS v ON v.id = ours.variant_id AND v.organization_id = b.organization_id
  WHERE b.is_active AND other.is_active AND other.organization_id = b.organization_id
    AND other.id <> b.id AND other.branch_id IS NOT DISTINCT FROM b.branch_id
    AND other.priority = b.priority
    AND (b.valid_to IS NULL OR other.valid_from IS NULL OR other.valid_from < b.valid_to)
    AND (other.valid_to IS NULL OR b.valid_from IS NULL OR b.valid_from < other.valid_to)
  ORDER BY other.id, v.sku
  LIMIT 1
) AS conflict ON true`;
