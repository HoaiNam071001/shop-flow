import { z } from 'zod';

import {
  priceBookSchema,
  priceBookStatus,
  pricePageQuerySchema,
  resolvedPriceSchema,
} from './catalog-prices';
import type { PriceBook, PriceBookStatus } from './catalog-prices';
import { pageSchema } from './pagination';

export const priceSimulationQuerySchema = pricePageQuerySchema.extend({
  branchId: priceBookSchema.innerType().shape.id,
  at: z.string().datetime({ offset: true }),
});
const reasonSchema = z.enum([
  'inactive',
  'other-branch',
  'not-started',
  'expired',
  'no-variant',
  'lower-priority',
  'common-scope',
  'higher-id',
]);
const exclusionSchema = priceBookSchema.innerType().pick({ id: true, name: true }).extend({
  reason: reasonSchema,
});
export const priceSimulationSchema = resolvedPriceSchema.extend({
  winnerName: z.string().nullable(),
  ...pageSchema(exclusionSchema).shape,
});
export type PriceSimulationQuery = z.infer<typeof priceSimulationQuerySchema>;
export type PriceSimulation = z.infer<typeof priceSimulationSchema>;
export type PriceExclusionReason = z.infer<typeof reasonSchema>;

const STATUS_REASON: Record<PriceBookStatus, PriceExclusionReason | undefined> = {
  off: 'inactive',
  upcoming: 'not-started',
  expired: 'expired',
  active: undefined,
};

export function priceExclusion(
  book: PriceBook & { price: number | null },
  winner: PriceBook | undefined,
  { branchId, at }: Pick<PriceSimulationQuery, 'branchId' | 'at'>,
): PriceExclusionReason {
  const statusReason = STATUS_REASON[priceBookStatus(book, new Date(at))];
  if (statusReason !== undefined) {
    return statusReason;
  }
  if (book.branchId !== null && book.branchId !== branchId) {
    return 'other-branch';
  }
  if (book.price === null || !winner) {
    return 'no-variant';
  }
  if (book.priority < winner.priority) {
    return 'lower-priority';
  }
  return book.branchId === null && winner.branchId !== null ? 'common-scope' : 'higher-id';
}
