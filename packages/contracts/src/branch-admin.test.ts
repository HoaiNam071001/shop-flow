import { describe, expect, it } from 'vitest';

import {
  branchAdminQuerySchema,
  createBranchSchema,
  openingHoursSchema,
  updateBranchSchema,
} from './branch-admin';

const week = Array.from({ length: 7 }, () => ({ opens: '07:00', closes: '22:00' }));
const valid = {
  code: ' q7 ',
  name: 'CN Quận 7',
  address: null,
  timezone: 'Asia/Ho_Chi_Minh',
  businessDayCutoff: '04:00',
  pricesIncludeTax: true,
  openingHours: week,
};

describe('createBranchSchema', () => {
  it('when the code has spaces and lower case then it is trimmed and upper-cased', () => {
    expect(createBranchSchema.parse(valid).code).toBe('Q7');
  });

  it('when the code is too short or has symbols then it is rejected', () => {
    expect(createBranchSchema.safeParse({ ...valid, code: 'A' }).success).toBe(false);
    expect(createBranchSchema.safeParse({ ...valid, code: 'Q-7' }).success).toBe(false);
  });

  it('when the time zone is not offered then it is rejected', () => {
    expect(createBranchSchema.safeParse({ ...valid, timezone: 'Europe/Paris' }).success).toBe(
      false,
    );
  });
});

describe('openingHoursSchema', () => {
  it('when a day closes after midnight or is closed then it is accepted', () => {
    const hours = [{ opens: '16:00', closes: '02:00' }, null, ...week.slice(2)];
    expect(openingHoursSchema.safeParse(hours).success).toBe(true);
  });

  it('when a day opens and closes at the same time or the week is short then it is rejected', () => {
    expect(
      openingHoursSchema.safeParse([{ opens: '08:00', closes: '08:00' }, ...week.slice(1)]).success,
    ).toBe(false);
    expect(openingHoursSchema.safeParse(week.slice(1)).success).toBe(false);
    expect(
      openingHoursSchema.safeParse([{ opens: '24:00', closes: '08:00' }, ...week.slice(1)]).success,
    ).toBe(false);
  });
});

describe('updateBranchSchema and branchAdminQuerySchema', () => {
  it('when only some fields are sent then the update is accepted, unknown keys are not', () => {
    expect(updateBranchSchema.safeParse({ name: 'Mới' }).success).toBe(true);
    expect(updateBranchSchema.safeParse({ isActive: false }).success).toBe(false);
  });

  it('when no status is given then the list shows active branches', () => {
    expect(branchAdminQuerySchema.parse({}).status).toBe('active');
    expect(branchAdminQuerySchema.safeParse({ status: 'gone' }).success).toBe(false);
  });
});
