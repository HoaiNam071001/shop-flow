import { z } from 'zod';

import { pageSchema } from './pagination';

/** A branch the caller works in. `pricesIncludeTax` says whether its prices already contain VAT. */
export const branchSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  address: z.string().nullable().optional(),
  timezone: z.string(),
  pricesIncludeTax: z.boolean(),
});

export const branchPageSchema = pageSchema(branchSchema);

export type Branch = z.infer<typeof branchSchema>;
