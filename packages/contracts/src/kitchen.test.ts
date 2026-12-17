import { describe, expect, it } from 'vitest';

import { canMoveKitchenItem, createStationSchema } from './kitchen';

describe('canMoveKitchenItem', () => {
  it('when the kitchen moves forward or undoes one step then it is allowed', () => {
    expect(canMoveKitchenItem('sent', 'preparing')).toBe(true);
    expect(canMoveKitchenItem('ready', 'preparing')).toBe(true);
    expect(canMoveKitchenItem('ready', 'served')).toBe(true);
  });

  it('when the line is pending, served or the move skips back then it is refused', () => {
    expect(canMoveKitchenItem('pending', 'preparing')).toBe(false);
    expect(canMoveKitchenItem('served', 'ready')).toBe(false);
    expect(canMoveKitchenItem('sent', 'served')).toBe(false);
  });
});

describe('createStationSchema', () => {
  it('when a category is listed twice then the station is refused', () => {
    const categoryId = '0198c000-0000-7000-8000-000000000001';
    const result = createStationSchema.safeParse({
      name: 'Bar',
      categoryIds: [categoryId, categoryId],
    });
    expect(result.success).toBe(false);
  });
});
