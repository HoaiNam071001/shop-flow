import { Injectable } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';

import { stationFor } from './station-routing';
import { StationRouter } from './stations.types';

@Injectable()
export class StationRouterRepository extends StationRouter {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async route(
    organizationId: string,
    branchId: string,
    variantIds: readonly string[],
  ): Promise<Map<string, string | null>> {
    const [variants, categories, stations] = await Promise.all([
      this.prisma.productVariant.findMany({
        where: { organizationId, id: { in: [...variantIds] } },
        select: { id: true, product: { select: { categoryId: true } } },
      }),
      this.prisma.category.findMany({
        where: { organizationId },
        select: { id: true, parentId: true },
      }),
      this.prisma.kitchenStation.findMany({
        where: { organizationId, branchId, isActive: true },
        select: { id: true, isDefault: true, categories: { select: { categoryId: true } } },
      }),
    ]);
    const parents = new Map(categories.map((c) => [c.id, c.parentId]));
    const routes = new Map(
      stations.flatMap((s) => s.categories.map((c) => [c.categoryId, s.id] as const)),
    );
    const fallback = stations.find((s) => s.isDefault)?.id ?? null;
    return new Map(
      variants.map((v) => [v.id, stationFor(v.product.categoryId, parents, routes, fallback)]),
    );
  }
}
