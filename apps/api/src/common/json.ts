import { type Prisma } from '@prisma/client';
import { z } from 'zod';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const jsonSchema: z.ZodType<Json> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(jsonSchema),
    z.record(z.string(), jsonSchema),
  ]),
);

/** Proves a value is plain JSON before it goes into a `Json` column, instead of casting it. */
export function toInputJsonObject(value: Record<string, unknown>): Prisma.InputJsonObject {
  return z.record(z.string(), jsonSchema).parse(value);
}
