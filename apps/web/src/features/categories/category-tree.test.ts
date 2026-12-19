import { CATEGORY_MAX_DEPTH } from '@shopflow/contracts';
import { describe, expect, it } from 'vitest';

import { DRINKS, TEA, MILK_TEA, FOOD, FIXTURE, category } from './categories-test-support';
import {
  buildTree,
  flattenTree,
  matchingIds,
  parentProblem,
  planMove,
  productTotal,
  subtreeHeight,
} from './category-tree';

describe('category tree', () => {
  it('when a branch contains products then its total includes all descendants', () => {
    const tree = buildTree(FIXTURE);

    expect(productTotal(tree, DRINKS.id)).toBe(10);
    expect(subtreeHeight(tree, DRINKS.id)).toBe(3);
    expect(flattenTree(tree, { open: (_, depth) => depth === 1 }).map(({ id }) => id)).toEqual([
      DRINKS.id,
      TEA.id,
      FOOD.id,
    ]);
  });

  it('when an inactive category matches then its active ancestors remain visible', () => {
    const tree = buildTree(FIXTURE);
    const included = matchingIds(tree, 'tra', false);

    expect(flattenTree(tree, { included, open: () => true }).map(({ id }) => id)).toEqual([
      DRINKS.id,
      TEA.id,
    ]);
  });

  it('when a category is moved before a sibling then only changed sorts are patched', () => {
    const tree = buildTree([...FIXTURE, category(10, 'Khác', { sort: 2 })]);

    expect(planMove(tree, { id: FOOD.id, targetId: DRINKS.id, zone: 'before' })).toEqual({
      changes: [
        { id: FOOD.id, sort: 0 },
        { id: DRINKS.id, sort: 1 },
      ],
    });
  });

  it('when a category is moved into a branch then it appends after normalized children', () => {
    const tree = buildTree([DRINKS, { ...TEA, sort: 9 }, FOOD]);

    expect(planMove(tree, { id: FOOD.id, targetId: DRINKS.id, zone: 'into' })).toEqual({
      changes: [
        { id: TEA.id, sort: 0 },
        { id: FOOD.id, parentId: DRINKS.id, sort: 1 },
      ],
      open: DRINKS.id,
    });
  });

  it('when a target is the source or its descendant then every drop zone is rejected', () => {
    const tree = buildTree(FIXTURE);

    expect(planMove(tree, { id: DRINKS.id, targetId: DRINKS.id, zone: 'after' })).toEqual({
      error: 'cycle',
    });
    expect(planMove(tree, { id: DRINKS.id, targetId: MILK_TEA.id, zone: 'before' })).toEqual({
      error: 'cycle',
    });
  });

  it('when a subtree would exceed five levels then it cannot be moved there', () => {
    const tree = buildTree([
      ...FIXTURE,
      category(5, 'Bánh', { parentId: FOOD.id }),
      category(6, 'Bánh ngọt', { parentId: category(5, '').id }),
    ]);
    const target = category(6, '').id;

    expect(subtreeHeight(tree, DRINKS.id)).toBe(CATEGORY_MAX_DEPTH - 2);
    expect(parentProblem(tree, target, DRINKS.id)).toBe('depth');
    expect(planMove(tree, { id: DRINKS.id, targetId: target, zone: 'into' })).toEqual({
      error: 'depth',
    });
  });
});
