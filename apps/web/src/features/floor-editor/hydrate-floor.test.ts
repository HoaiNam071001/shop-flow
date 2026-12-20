import { floorPlanViewSchema } from '@shopflow/contracts';
import { expect, it } from 'vitest';

import { hydrateFloor } from './hydrate-floor';

const LEGACY_ID = '0198a000-0000-7000-8000-000000000010';
const POSITIONED_ID = '0198a000-0000-7000-8000-000000000011';

it('assigns legacy tables the first free cells and leaves the server view unchanged', () => {
  const view = floorPlanViewSchema.parse({
    version: 0,
    zones: [
      {
        name: 'Tầng 1',
        width: 2,
        height: 1,
        decor: [{ kind: 'wall', cells: [[0, 0]] }],
        tables: [
          { id: LEGACY_ID, code: 'A1', seats: null, cells: null },
          { id: POSITIONED_ID, code: 'A2', seats: 4, cells: [[1, 0]] },
        ],
      },
    ],
    unassigned: [],
  });
  const zones = hydrateFloor(view);
  expect(zones[0]).toMatchObject({
    width: 2,
    height: 2,
    tables: [
      { id: LEGACY_ID, code: 'A1', seats: 2, cells: [[0, 1]] },
      { id: POSITIONED_ID, cells: [[1, 0]] },
    ],
  });
  expect(view.zones[0]?.tables[0]?.cells).toBeNull();
});

it('places unzoned legacy tables in a virtual zone that can be saved', () => {
  const view = floorPlanViewSchema.parse({
    version: 0,
    zones: [],
    unassigned: [{ id: LEGACY_ID, code: 'A1', seats: 4, cells: null }],
  });
  expect(hydrateFloor(view)).toMatchObject([
    {
      name: 'Chưa phân khu',
      tables: [{ id: LEGACY_ID, cells: [[0, 0]] }],
    },
  ]);
});
