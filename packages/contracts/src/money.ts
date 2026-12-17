import { z } from 'zod';

/** Money on the wire: integer amount in the smallest currency unit (VND). */
export const moneySchema = z.number().int().safe();
export const nonNegativeMoneySchema = moneySchema.nonnegative();
