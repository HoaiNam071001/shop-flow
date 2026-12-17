import { type Category } from '@shopflow/contracts';

export type CategoryIndex = ReadonlyMap<string, Pick<Category, 'id' | 'parentId'>>;

export function indexCategories(categories: readonly Category[]): CategoryIndex {
  return new Map(categories.map((category) => [category.id, category]));
}

/** Levels from the root down to `id`, counting `id` itself. A root is level 1. */
export function levelOf(index: CategoryIndex, id: string): number {
  let level = 0;
  const seen = new Set<string>();
  for (let current: string | null = id; current !== null && !seen.has(current);) {
    seen.add(current);
    level += 1;
    current = index.get(current)?.parentId ?? null;
  }
  return level;
}

/** True when `candidate` is `ancestorId` itself or sits anywhere below it. */
export function isInSubtree(index: CategoryIndex, ancestorId: string, candidate: string): boolean {
  const seen = new Set<string>();
  for (let current: string | null = candidate; current !== null && !seen.has(current);) {
    if (current === ancestorId) {
      return true;
    }
    seen.add(current);
    current = index.get(current)?.parentId ?? null;
  }
  return false;
}

/** Levels the subtree under `id` adds below it (a leaf adds 0). */
export function subtreeHeight(categories: readonly Category[], id: string): number {
  const childrenOf = new Map<string, string[]>();
  for (const category of categories) {
    if (category.parentId !== null) {
      childrenOf.set(category.parentId, [
        ...(childrenOf.get(category.parentId) ?? []),
        category.id,
      ]);
    }
  }
  const height = (node: string, guard: Set<string>): number => {
    if (guard.has(node)) {
      return 0;
    }
    const next = new Set(guard).add(node);
    return Math.max(0, ...(childrenOf.get(node) ?? []).map((child) => 1 + height(child, next)));
  };
  return height(id, new Set());
}
