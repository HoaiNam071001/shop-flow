import { describe, expect, it } from 'vitest';

import {
  ORDER_STATUS_TRANSITIONS,
  ORDER_STATUSES,
  addOrderItemSchema,
  createOrderSchema,
  isOrderOpen,
  removeOrderItemQuerySchema,
} from './pos-orders';
import { createTableSchema } from './pos-tables';

const branchId = '0198a000-0000-7000-8000-000000000001';
const tableId = '0198a000-0000-7000-8000-000000000002';

describe('createOrderSchema', () => {
  it('when a dine-in order has a table then it is accepted with defaults', () => {
    const order = createOrderSchema.parse({ branchId, channel: 'dine_in', tableId });

    expect(order).toMatchObject({ tableId, guestCount: null, note: null });
  });

  it.each([
    ['a dine-in order has no table', { channel: 'dine_in' }],
    ['a takeaway order has a table', { channel: 'takeaway', tableId }],
    ['an unknown field is sent', { channel: 'takeaway', discount: 10 }],
  ])('when %s then it is refused', (_name, extra) => {
    expect(createOrderSchema.safeParse({ branchId, ...extra }).success).toBe(false);
  });
});

describe('order items', () => {
  it('when the quantity is zero or fractional then it is refused', () => {
    const base = { version: 0, variantId: tableId };

    expect(addOrderItemSchema.safeParse({ ...base, quantity: 0 }).success).toBe(false);
    expect(addOrderItemSchema.safeParse({ ...base, quantity: 1.5 }).success).toBe(false);
    expect(addOrderItemSchema.parse({ ...base, quantity: 2 }).modifierIds).toEqual([]);
  });

  it('when the version comes from the query string then it is read as a number', () => {
    expect(removeOrderItemQuerySchema.parse({ version: '3' })).toEqual({ version: 3 });
    expect(removeOrderItemQuerySchema.safeParse({ version: '-1' }).success).toBe(false);
  });
});

describe('order status', () => {
  it('when an order is cancelled, paid or refunded then it is no longer open', () => {
    expect(ORDER_STATUSES.filter(isOrderOpen)).toEqual([
      'draft',
      'confirmed',
      'in_progress',
      'ready',
      'served',
    ]);
  });

  it('when a status is final then nothing follows it, and draft never comes back', () => {
    expect(ORDER_STATUS_TRANSITIONS.cancelled).toEqual([]);
    expect(ORDER_STATUS_TRANSITIONS.refunded).toEqual([]);
    expect(Object.values(ORDER_STATUS_TRANSITIONS).flat()).not.toContain('draft');
  });
});

describe('createTableSchema', () => {
  it('when only a code is given then zone and seats are empty', () => {
    expect(createTableSchema.parse({ code: 'B01' })).toEqual({
      code: 'B01',
      zone: null,
      seats: null,
      sort: 0,
    });
  });
});
