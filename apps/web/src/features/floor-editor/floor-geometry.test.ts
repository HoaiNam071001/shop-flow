import { expect, it } from 'vitest';

import { bounds, conflict, rect, rotate, type FloorZone } from './floor-geometry';

const table = { code: 'A1', seats: 2, cells: rect({ x: 1, y: 1, w: 2, h: 1 }) };
const zone: FloorZone = {
  name: 'Tầng 1',
  width: 4,
  height: 3,
  tables: [table],
  decor: [{ kind: 'wall', cells: [[0, 0]] }],
};

it('bounds, draws and rotates an irregular footprint from its top-left corner', () => {
  const cells = [...table.cells, ...rect({ x: 1, y: 2, w: 1, h: 1 })];
  expect(bounds(cells)).toEqual({ x: 1, y: 1, w: 2, h: 2 });
  expect(rotate(cells)).toEqual([
    [2, 1],
    [2, 2],
    [1, 1],
  ]);
});

it('checks grid edges and collisions with tables and decor', () => {
  expect(conflict(zone, [[4, 2]])).toBe('floor.outside');
  expect(conflict(zone, [[-1, 0]])).toBe('floor.outside');
  expect(conflict(zone, [[1, 1]])).toBe('floor.occupied');
  expect(conflict(zone, [[0, 0]], table)).toBe('floor.occupied');
  expect(conflict(zone, [[1, 1]], table)).toBeUndefined();
});
