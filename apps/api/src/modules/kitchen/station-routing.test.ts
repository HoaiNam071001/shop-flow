import { describe, expect, it } from 'vitest';

import { stationFor } from './station-routing';

const parents = new Map<string, string | null>([
  ['drinks', null],
  ['coffee', 'drinks'],
  ['iced', 'coffee'],
  ['food', null],
]);
const routes = new Map([['drinks', 'bar']]);

describe('stationFor', () => {
  it('when an ancestor is routed then the nearest one wins', () => {
    expect(stationFor('iced', parents, routes, 'kitchen')).toBe('bar');
    expect(stationFor('iced', parents, new Map([...routes, ['coffee', 'espresso']]), null)).toBe(
      'espresso',
    );
  });

  it('when nothing routes then the default station, or none', () => {
    expect(stationFor('food', parents, routes, 'kitchen')).toBe('kitchen');
    expect(stationFor(null, parents, routes, null)).toBeNull();
  });

  it('when the tree has a cycle then the walk still ends', () => {
    const loop = new Map<string, string | null>([
      ['a', 'b'],
      ['b', 'a'],
    ]);
    expect(stationFor('a', loop, new Map(), 'kitchen')).toBe('kitchen');
  });
});
