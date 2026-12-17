import { Injectable } from '@nestjs/common';
import type {
  PriceBook,
  CreatePriceBook,
  PriceBookItem,
  VariantPriceBook,
  CursorQuery,
} from '@shopflow/contracts';

import { orConflict } from '@/common/errors/unique-conflict';
import { PrismaService } from '@/prisma/prisma.service';

import { toPriceBook } from './prices.mapper';
import type { PriceStore } from './prices.types';

@Injectable()
export class PriceRepository implements PriceStore {
  constructor(private readonly db: PrismaService) {}
  async list(
    organizationId: string,
    { cursor, limit }: CursorQuery,
    branches?: readonly string[],
  ): Promise<PriceBook[]> {
    const rows = await this.db.priceBook.findMany({
      where: {
        organizationId,
        id: { gt: cursor },
        OR: branches ? [{ branchId: null }, { branchId: { in: [...branches] } }] : undefined,
      },
      orderBy: { id: 'asc' },
      take: limit + 1,
    });
    return rows.map(toPriceBook);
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
  items(
    organizationId: string,
    priceBookId: string,
    { cursor, limit }: CursorQuery,
  ): Promise<PriceBookItem[]> {
    return this.db.priceBookItem.findMany({
      where: { organizationId, priceBookId, variantId: { gt: cursor } },
      select: { variantId: true, price: true },
      orderBy: { variantId: 'asc' },
      take: limit + 1,
    });
  }
  async put(organizationId: string, priceBookId: string, items: PriceBookItem[]): Promise<void> {
    const writes = items.map(({ variantId, price }) =>
      this.db.priceBookItem.upsert({
        where: { organizationId, priceBookId_variantId: { priceBookId, variantId } },
        create: { organizationId, priceBookId, variantId, price },
        update: { price },
      }),
    );
    await orConflict(this.db.$transaction(writes), 'Price item conflict');
  }
  async remove(organizationId: string, priceBookId: string, variantId: string): Promise<boolean> {
    const result = await this.db.priceBookItem.deleteMany({
      where: { organizationId, priceBookId, variantId },
    });
    return result.count > 0;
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
