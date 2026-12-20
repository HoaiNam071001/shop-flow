import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { priceBookStatus } from '@shopflow/contracts';
import type {
  PriceBook,
  PriceBookListRow,
  PriceLine,
  PriceVariant,
  PriceVariantQuery,
  PriceConflict,
  PriceDraft,
  CreatePriceBook,
  PriceBookItem,
  VariantPriceBook,
  CursorQuery,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { bookFilters, PRICE_CONFLICT_JOIN, PRICE_LIST_COLUMNS } from './price-list.sql';
import {
  priceVariantSelect,
  toPriceVariant,
  variantOptions,
  variantPageIds,
  type VariantRow,
} from './price-variants.repository';
import { priceBookChanged } from './prices.errors';
import { toPriceBook } from './prices.mapper';
import type { PriceListFilter, PriceStore, SimulationFilter } from './prices.types';

type ListRow = Parameters<typeof toPriceBook>[0] & {
  itemCount: number;
  conflict: PriceConflict | null;
};

@Injectable()
export class PriceRepository implements PriceStore {
  constructor(private readonly db: PrismaService) {}
  async list(
    organizationId: string,
    filter: PriceListFilter,
  ): Promise<{ rows: PriceBookListRow[]; total: number }> {
    const where = bookFilters(organizationId, filter);
    const { cursor, limit } = filter.page;
    const after = cursor ? Prisma.sql`AND b.id > ${cursor}::uuid` : Prisma.empty;
    const [rows, totals] = await this.db.$transaction(
      [
        this.db.$queryRaw<ListRow[]>(Prisma.sql`
        SELECT ${PRICE_LIST_COLUMNS},
          (SELECT count(*)::int FROM price_book_items AS i
            WHERE i.price_book_id = b.id AND i.organization_id = b.organization_id) AS "itemCount",
          CASE WHEN conflict.id IS NOT NULL THEN row_to_json(conflict) END AS conflict
        FROM (
          SELECT * FROM price_books AS b WHERE ${where} ${after}
          ORDER BY b.id LIMIT ${limit + 1}
        ) AS b
        ${PRICE_CONFLICT_JOIN}
        ORDER BY b.id
      `),
        this.db.$queryRaw<{ total: number }[]>(Prisma.sql`
        SELECT count(*)::int AS total FROM price_books AS b WHERE ${where}
      `),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    return {
      rows: rows.map((row) => {
        const book = toPriceBook(row);
        return {
          ...book,
          itemCount: row.itemCount,
          conflict: row.conflict,
          status: priceBookStatus(book, filter.now),
        };
      }),
      total: totals[0]?.total ?? 0,
    };
  }
  async find(organizationId: string, id: string): Promise<PriceBook | null> {
    const row = await this.db.priceBook.findFirst({ where: { organizationId, id } });
    return row ? toPriceBook(row) : null;
  }
  async create(organizationId: string, input: CreatePriceBook): Promise<PriceBook> {
    return toPriceBook(await this.db.priceBook.create({ data: { organizationId, ...input } }));
  }
  async replace(
    organizationId: string,
    before: PriceBook,
    data: CreatePriceBook,
  ): Promise<PriceBook | null> {
    const [row] = await this.db.priceBook.updateManyAndReturn({
      where: { organizationId, ...before },
      data,
    });
    return row ? toPriceBook(row) : null;
  }
  async branch(organizationId: string, id: string): Promise<boolean> {
    return (await this.db.branch.count({ where: { organizationId, id } })) > 0;
  }
  variants(organizationId: string, ids: string[]): Promise<{ basePrice: number }[]> {
    return this.db.productVariant.findMany({
      where: { organizationId, id: { in: ids } },
      select: { basePrice: true },
    });
  }
  async items(
    organizationId: string,
    priceBookId: string,
    { cursor, limit }: CursorQuery,
  ): Promise<PriceLine[]> {
    const rows = await this.db.priceBookItem.findMany({
      where: { organizationId, priceBookId, variantId: { gt: cursor } },
      select: { price: true, variant: { select: priceVariantSelect } },
      orderBy: { variantId: 'asc' },
      take: limit + 1,
    });
    const labels = await variantOptions(
      this.db,
      organizationId,
      rows.map(({ variant }) => variant),
    );
    return rows.map(({ price, variant }) => ({ ...toPriceVariant(variant, labels), price }));
  }
  private async variantDtos(org: string, rows: VariantRow[]): Promise<PriceVariant[]> {
    const labels = await variantOptions(this.db, org, rows);
    return rows.map((row) => toPriceVariant(row, labels));
  }
  async variantPage(organizationId: string, query: PriceVariantQuery): Promise<PriceVariant[]> {
    const ids = await variantPageIds(this.db, organizationId, query);
    const rows = await this.db.productVariant.findMany({
      where: { organizationId, id: { in: ids.map(({ id }) => id) } },
      orderBy: { id: 'asc' },
      select: priceVariantSelect,
    });
    return this.variantDtos(organizationId, rows);
  }
  async variantSkus(organizationId: string, skus: string[]): Promise<PriceVariant[]> {
    const rows = await this.db.productVariant.findMany({
      where: { organizationId, sku: { in: skus, mode: 'insensitive' } },
      select: priceVariantSelect,
    });
    return this.variantDtos(organizationId, rows);
  }
  async simulation(
    organizationId: string,
    { cursor, limit, branches, variantId, winnerId }: SimulationFilter,
  ): Promise<(PriceBook & { price: number | null })[]> {
    const rows = await this.db.priceBook.findMany({
      where: {
        organizationId,
        id: { gt: cursor, not: winnerId ?? undefined },
        OR: branches ? [{ branchId: null }, { branchId: { in: [...branches] } }] : undefined,
      },
      include: { items: { where: { organizationId, variantId }, select: { price: true } } },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
    return rows.map((row) => ({ ...toPriceBook(row), price: row.items[0]?.price ?? null }));
  }
  async saveDraft(
    organizationId: string,
    { book, upserts, removed }: PriceDraft,
    before?: PriceBook,
  ): Promise<PriceBook | null> {
    return orConflict(
      this.db.$transaction(async (tx) => {
        const [row] = before
          ? await tx.priceBook.updateManyAndReturn({
              where: { organizationId, ...before },
              data: book,
            })
          : [await tx.priceBook.create({ data: { organizationId, ...book } })];
        if (!row) {
          return null;
        }
        await applyDraftItems(tx, { organizationId, priceBookId: row.id }, upserts, removed);
        return toPriceBook(row);
      }),
      'Price item conflict',
    );
  }
  async put(organizationId: string, book: PriceBook, items: PriceBookItem[]): Promise<void> {
    await orConflict(
      this.db.$transaction(async (tx) => {
        await lockBookScope(tx, organizationId, book);
        await applyDraftItems(tx, { organizationId, priceBookId: book.id }, items, []);
      }),
      'Price item conflict',
    );
  }
  async remove(organizationId: string, book: PriceBook, variantId: string): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      await lockBookScope(tx, organizationId, book);
      const result = await tx.priceBookItem.deleteMany({
        where: { organizationId, priceBookId: book.id, variantId },
      });
      return result.count > 0;
    });
  }
  async candidates(
    organizationId: string,
    variantId: string,
    branchId: string,
  ): Promise<VariantPriceBook[]> {
    const rows = await this.db.priceBookItem.findMany({
      where: {
        organizationId,
        variantId,
        priceBook: { organizationId, isActive: true, OR: [{ branchId }, { branchId: null }] },
      },
      include: { priceBook: true },
    });
    return rows.map(({ priceBook, price }) => ({ ...toPriceBook(priceBook), price }));
  }
}

async function applyDraftItems(
  tx: Prisma.TransactionClient,
  owner: { organizationId: string; priceBookId: string },
  upserts: PriceBookItem[],
  removed: string[],
): Promise<void> {
  if (removed.length) {
    await tx.priceBookItem.deleteMany({ where: { ...owner, variantId: { in: removed } } });
  }
  if (upserts.length) {
    await tx.$executeRaw`
      INSERT INTO price_book_items (organization_id, price_book_id, variant_id, price)
      SELECT ${owner.organizationId}::uuid, ${owner.priceBookId}::uuid, item."variantId", item.price
      FROM jsonb_to_recordset(${JSON.stringify(upserts)}::jsonb) AS item("variantId" uuid, price integer)
      ON CONFLICT (price_book_id, variant_id) DO UPDATE SET price = EXCLUDED.price
      WHERE price_book_items.organization_id = EXCLUDED.organization_id
    `;
  }
}

async function lockBookScope(
  tx: Prisma.TransactionClient,
  organizationId: string,
  { id, branchId }: PriceBook,
): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM price_books
    WHERE organization_id = ${organizationId}::uuid AND id = ${id}::uuid
      AND branch_id IS NOT DISTINCT FROM ${branchId}::uuid
    FOR UPDATE
  `;
  if (!rows.length) {
    throw priceBookChanged();
  }
}
