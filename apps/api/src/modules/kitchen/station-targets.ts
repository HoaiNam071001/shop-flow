import type { Prisma } from '@prisma/client';
import { NEEDS_PREP_BEHAVIOR, type StationInput } from '@shopflow/contracts';

import { invalidTargets } from './kitchen-errors';
import { type KitchenBranch } from './kitchen-rows';

type Tx = Prisma.TransactionClient;

function missing(wanted: readonly string[], found: readonly { id: string }[]): string[] {
  const ids = new Set(found.map(({ id }) => id));
  return wanted.filter((id) => !ids.has(id));
}

/**
 * Every id the station names must be usable here: its printer belongs to the branch, each product
 * type is active and needs preparation, each category belongs to the organization.
 */
export async function checkStationTargets(
  tx: Tx,
  scope: KitchenBranch,
  input: StationInput,
): Promise<void> {
  const { organizationId } = scope;
  const [printers, types, categories] = await Promise.all([
    input.printerId
      ? tx.printer.findMany({ where: { ...scope, id: input.printerId }, select: { id: true } })
      : [],
    tx.productType.findMany({
      where: {
        organizationId,
        id: { in: input.productTypeIds },
        isActive: true,
        behaviors: { path: [NEEDS_PREP_BEHAVIOR], equals: true },
      },
      select: { id: true },
    }),
    tx.category.findMany({
      where: { organizationId, id: { in: input.categoryIds } },
      select: { id: true },
    }),
  ]);
  const details = {
    printerId: input.printerId ? missing([input.printerId], printers) : [],
    productTypeIds: missing(input.productTypeIds, types),
    categoryIds: missing(input.categoryIds, categories),
  };
  if (Object.values(details).some((ids) => ids.length > 0)) {
    throw invalidTargets(details);
  }
}

/** Gives the station exactly these routes, taking each one away from the station that had it. */
export async function replaceRoutes(
  tx: Tx,
  scope: KitchenBranch,
  stationId: string,
  input: Pick<StationInput, 'productTypeIds' | 'categoryIds'>,
): Promise<void> {
  await tx.kitchenStationRoute.deleteMany({
    where: {
      ...scope,
      OR: [
        { stationId },
        { productTypeId: { in: input.productTypeIds } },
        { categoryId: { in: input.categoryIds } },
      ],
    },
  });
  const data = [
    ...input.productTypeIds.map((productTypeId) => ({ ...scope, stationId, productTypeId })),
    ...input.categoryIds.map((categoryId) => ({ ...scope, stationId, categoryId })),
  ];
  await tx.kitchenStationRoute.createMany({ data });
}
