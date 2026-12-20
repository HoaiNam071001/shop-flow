import { z } from 'zod';

import { DEFAULT_SHIFTS_ENABLED, branchSchema } from './branches';
import { cursorQuerySchema, pageSchema } from './pagination';
import { DEFAULT_ORDER_FLOW, orderFlowSchema } from './pos-orders';

/** A50 Chi nhánh: the admin view of a branch, its settings and its life cycle. */

export const BRANCH_CODE_PATTERN = /^[A-Z0-9]{2,10}$/;
export const BRANCH_NAME_MAX_LENGTH = 80;
export const BRANCH_ADDRESS_MAX_LENGTH = 200;
export const BRANCH_SEARCH_MAX_LENGTH = 80;
/** Days of `openingHours`, Monday first (ISO weekday order). */
export const WEEK_DAYS = 7;
export const DEFAULT_BUSINESS_DAY_CUTOFF = '04:00';
/** Time zones a branch can pick. The first one is the default. */
export const BRANCH_TIMEZONES = ['Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'Asia/Singapore'] as const;
export const BRANCH_STATUSES = ['active', 'inactive', 'all'] as const;

/** `HH:MM`, 24-hour. */
export const clockTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** One day of opening hours. `closes` before `opens` means the branch closes after midnight. */
export const openingSlotSchema = z
  .object({ opens: clockTimeSchema, closes: clockTimeSchema })
  .strict()
  .refine((slot) => slot.opens !== slot.closes, { path: ['closes'] });

/** Seven days, Monday first; `null` is a closed day. */
export const openingHoursSchema = z.array(openingSlotSchema.nullable()).length(WEEK_DAYS);

const code = z.string().trim().toUpperCase().regex(BRANCH_CODE_PATTERN);
const name = z.string().trim().min(1).max(BRANCH_NAME_MAX_LENGTH);
const address = z.string().trim().max(BRANCH_ADDRESS_MAX_LENGTH);
const timezone = z.enum(BRANCH_TIMEZONES);

const branchFields = z
  .object({
    code,
    name,
    /** Empty means "no address". */
    address: address.nullable(),
    timezone,
    businessDayCutoff: clockTimeSchema,
    pricesIncludeTax: z.boolean(),
    openingHours: openingHoursSchema,
    orderFlow: orderFlowSchema,
    shiftsEnabled: z.boolean(),
  })
  .strict();

export const createBranchSchema = branchFields.extend({
  orderFlow: orderFlowSchema.default(DEFAULT_ORDER_FLOW),
  shiftsEnabled: branchFields.shape.shiftsEnabled.default(DEFAULT_SHIFTS_ENABLED),
});
/** `code` can change only while the branch has no order: it prefixes every order code. */
export const updateBranchSchema = branchFields.partial().strict();

export const branchDetailSchema = branchSchema.extend({
  address: z.string().nullable(),
  businessDayCutoff: clockTimeSchema,
  /** Null until someone sets the hours. */
  openingHours: openingHoursSchema.nullable(),
  isActive: z.boolean(),
  /** True once the branch has an order: the code is then fixed. */
  codeLocked: z.boolean(),
});

export const branchAdminQuerySchema = cursorQuerySchema.extend({
  status: z.enum(BRANCH_STATUSES).default('active'),
  q: z.string().trim().max(BRANCH_SEARCH_MAX_LENGTH).optional(),
});

export const branchDetailPageSchema = pageSchema(branchDetailSchema);

/** `details` of a CONFLICT error from the branch endpoints, so the screen can say what to fix. */
export const branchConflictSchema = z.discriminatedUnion('reason', [
  z.object({
    reason: z.literal('code_taken'),
    branch: z.object({ code: z.string(), name: z.string() }),
  }),
  z.object({ reason: z.literal('code_locked') }),
  z.object({ reason: z.literal('open_orders'), openOrders: z.number().int() }),
  z.object({ reason: z.literal('last_active') }),
]);

export type BranchTimezone = (typeof BRANCH_TIMEZONES)[number];
export type BranchStatusFilter = (typeof BRANCH_STATUSES)[number];
export type OpeningSlot = z.infer<typeof openingSlotSchema>;
export type OpeningHours = z.infer<typeof openingHoursSchema>;
export type CreateBranch = z.input<typeof createBranchSchema>;
export type UpdateBranch = z.infer<typeof updateBranchSchema>;
export type BranchDetail = z.input<typeof branchDetailSchema>;
export type BranchAdminQuery = z.infer<typeof branchAdminQuerySchema>;
export type BranchConflict = z.infer<typeof branchConflictSchema>;
