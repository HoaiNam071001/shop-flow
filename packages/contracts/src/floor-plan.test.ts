import { describe, expect, it } from 'vitest';

import { floorPlanSchema, type FloorPlan } from './floor-plan';

function plan(): FloorPlan {
  return {
    version: 0,
    zones: [
      {
        name: 'Tầng 1',
        width: 3,
        height: 3,
        decor: [],
        tables: [
          {
            code: 'a1',
            seats: 2,
            cells: [
              [0, 0],
              [0, 1],
            ],
          },
        ],
      },
    ],
  };
}

describe('floorPlanSchema', () => {
  it('normalizes codes and accepts the whole floor plan', () => {
    expect(floorPlanSchema.parse(plan()).zones[0]?.tables[0]?.code).toBe('A1');
  });

  it('rejects an overlap between a table and decor', () => {
    const input = plan();
    input.zones[0]?.decor.push({ kind: 'wall', cells: [[0, 1]] });
    expect(floorPlanSchema.safeParse(input).success).toBe(false);
  });

  it('rejects repeated cells in a single footprint', () => {
    const input = plan();
    input.zones[0]?.tables[0]?.cells.push([0, 0]);
    expect(floorPlanSchema.safeParse(input).success).toBe(false);
  });

  it('rejects a cell past the configured grid', () => {
    const input = plan();
    input.zones[0]?.decor.push({ kind: 'door', cells: [[3, 0]] });
    expect(floorPlanSchema.safeParse(input).success).toBe(false);
  });

  it('rejects duplicate table codes across zones regardless of case', () => {
    const input = plan();
    input.zones.push({
      name: 'Tầng 2',
      width: 3,
      height: 3,
      decor: [],
      tables: [{ code: ' A1 ', seats: 3, cells: [[0, 0]] }],
    });
    expect(floorPlanSchema.safeParse(input).success).toBe(false);
  });

  it('rejects case-insensitive duplicate zone names and unknown keys', () => {
    const input = plan();
    input.zones.push({ name: ' tầng 1 ', width: 1, height: 1, decor: [], tables: [] });
    expect(floorPlanSchema.safeParse(input).success).toBe(false);
    expect(floorPlanSchema.safeParse({ ...plan(), unknown: true }).success).toBe(false);
  });
});
