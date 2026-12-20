import { Prisma } from '@prisma/client';
import type { PriceVariant, PriceVariantQuery } from '@shopflow/contracts';

import type { PrismaService } from '@/prisma/prisma.service';

import { nameSearchSql } from './product-search';

export const priceVariantSelect = {
  id: true,
  basePrice: true,
  sku: true,
  optionValues: true,
  product: { select: { name: true } },
} satisfies Prisma.ProductVariantSelect;

export type VariantRow = Prisma.ProductVariantGetPayload<{ select: typeof priceVariantSelect }>;

function optionIds(values: Prisma.JsonValue): string[] {
  if (values === null || typeof values !== 'object' || Array.isArray(values)) {
    return [];
  }
  return Object.values(values).filter((value): value is string => typeof value === 'string');
}

export async function variantOptions(
  db: PrismaService,
  organizationId: string,
  rows: VariantRow[],
): Promise<Map<string, string>> {
  const ids = [...new Set(rows.flatMap((row) => optionIds(row.optionValues)))];
  if (!ids.length) {
    return new Map();
  }
  const values = await db.optionValue.findMany({
    where: { id: { in: ids }, optionGroup: { organizationId } },
    orderBy: [{ optionGroup: { sort: 'asc' } }, { sort: 'asc' }, { id: 'asc' }],
    select: { id: true, label: true },
  });
  return new Map(values.map(({ id, label }) => [id, label]));
}

export function toPriceVariant(row: VariantRow, labels: ReadonlyMap<string, string>): PriceVariant {
  const ids = new Set(optionIds(row.optionValues));
  return {
    variantId: row.id,
    sku: row.sku,
    basePrice: row.basePrice,
    productName: row.product.name,
    optionLabel: [...labels]
      .filter(([id]) => ids.has(id))
      .map(([, label]) => label)
      .join(' / '),
  };
}

export function variantPageIds(
  db: PrismaService,
  organizationId: string,
  { cursor, limit, q, categoryId }: PriceVariantQuery,
): Promise<{ id: string }[]> {
  const after = cursor ? Prisma.sql`AND v.id > ${cursor}::uuid` : Prisma.empty;
  const category = categoryId ? Prisma.sql`AND p.category_id = ${categoryId}::uuid` : Prisma.empty;
  const search = q
    ? Prisma.sql`AND (
    ${nameSearchSql(Prisma.sql`p.name`, q)}
    OR strpos(lower(v.sku), ${q.toLowerCase()}) > 0
  )`
    : Prisma.empty;
  return db.$queryRaw(Prisma.sql`
    SELECT v.id FROM product_variants AS v
    JOIN products AS p ON p.id = v.product_id AND p.organization_id = v.organization_id
    WHERE v.organization_id = ${organizationId}::uuid ${after} ${category} ${search}
    ORDER BY v.id LIMIT ${limit + 1}
  `);
}
