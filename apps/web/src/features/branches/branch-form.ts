import {
  BRANCH_ADDRESS_MAX_LENGTH,
  BRANCH_TIMEZONES,
  clockTimeSchema,
  createBranchSchema,
  DEFAULT_BUSINESS_DAY_CUTOFF,
  DEFAULT_ORDER_FLOW,
  DEFAULT_SHIFTS_ENABLED,
  WEEK_DAYS,
  type BranchDetail,
  type CreateBranch,
  type OpeningHours,
  type OpeningSlot,
} from '@shopflow/contracts';
import { z } from 'zod';

/** Hours a newly opened day starts with, before the user changes them. */
export const DEFAULT_SLOT: OpeningSlot = { opens: '07:00', closes: '22:00' };

const daySchema = z
  .object({ isOpen: z.boolean(), opens: clockTimeSchema, closes: clockTimeSchema })
  .refine((day) => !day.isOpen || day.opens !== day.closes, { path: ['closes'] });

/** The A50 form: the API body, with an editable row (open or not) for each day. */
export const branchFormSchema = createBranchSchema.extend({
  address: z.string().trim().max(BRANCH_ADDRESS_MAX_LENGTH),
  openingHours: z.array(daySchema).length(WEEK_DAYS),
});

export type BranchFormInput = z.input<typeof branchFormSchema>;
export type BranchForm = z.output<typeof branchFormSchema>;
export type FormDay = z.infer<typeof daySchema>;

const toDay = (slot: OpeningSlot | null): FormDay =>
  slot ? { isOpen: true, ...slot } : { isOpen: false, ...DEFAULT_SLOT };

const NEW_BRANCH: BranchForm = {
  code: '',
  name: '',
  address: '',
  timezone: BRANCH_TIMEZONES[0],
  businessDayCutoff: DEFAULT_BUSINESS_DAY_CUTOFF,
  pricesIncludeTax: true,
  orderFlow: DEFAULT_ORDER_FLOW,
  shiftsEnabled: DEFAULT_SHIFTS_ENABLED,
  openingHours: Array.from({ length: WEEK_DAYS }, () => toDay(DEFAULT_SLOT)),
};

/** Form values of an existing branch, or of a new one (every day 07:00–22:00). */
export function formValues(branch?: BranchDetail): BranchForm {
  if (!branch) {
    return NEW_BRANCH;
  }
  return {
    code: branch.code,
    name: branch.name,
    address: branch.address ?? '',
    timezone: BRANCH_TIMEZONES.find((zone) => zone === branch.timezone) ?? BRANCH_TIMEZONES[0],
    businessDayCutoff: branch.businessDayCutoff,
    pricesIncludeTax: branch.pricesIncludeTax,
    orderFlow: branch.orderFlow ?? DEFAULT_ORDER_FLOW,
    shiftsEnabled: branch.shiftsEnabled ?? DEFAULT_SHIFTS_ENABLED,
    openingHours: branch.openingHours?.map(toDay) ?? NEW_BRANCH.openingHours,
  };
}

export function toInput(form: BranchForm): CreateBranch {
  const openingHours: OpeningHours = form.openingHours.map((day) =>
    day.isOpen ? { opens: day.opens, closes: day.closes } : null,
  );
  return { ...form, address: form.address === '' ? null : form.address, openingHours };
}

/** A slot that closes earlier than it opens runs past midnight. */
export const isOvernight = (slot: OpeningSlot): boolean => slot.closes < slot.opens;

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

/** Today's index (Monday = 0) in the branch's own time zone. */
export function todayIndex(timezone: string, now: Date): number {
  const name = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: timezone }).format(
    now,
  );
  return WEEKDAY_INDEX[name] ?? 0;
}
