import { z } from 'zod';

import { pageSchema } from './pagination';
import { DEFAULT_ORDER_FLOW, orderFlowSchema } from './pos-orders';

/** A branch the caller works in. `pricesIncludeTax` says whether its prices already contain VAT. */
export const branchSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  address: z.string().nullable().optional(),
  timezone: z.string(),
  pricesIncludeTax: z.boolean(),
  orderFlow: orderFlowSchema.default(DEFAULT_ORDER_FLOW),
});

export const branchPageSchema = pageSchema(branchSchema);

/** Legacy payloads may omit the flow. Parsing supplies the default. */
export type Branch = z.input<typeof branchSchema>;
