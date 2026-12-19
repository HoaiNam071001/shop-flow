import { CATEGORY_MAX_DEPTH, type Category } from '@shopflow/contracts';

import { normalizeSearch } from '@/lib/normalize-search';

export type CategoryTree = {
  children: ReadonlyMap<string | null, readonly Category[]>;
  nodes: ReadonlyMap<string, Category>;
};

export type CategoryRow = {
  id: string;
  category: Category;
  depth: number;
  total: number;
  branch: boolean;
  expanded: boolean;
  index: number;
  siblings: number;
};

export type DropZone = 'before' | 'after' | 'into';
export type MoveError = 'cycle' | 'depth';
export type SortChange = { id: string; parentId?: string | null; sort: number };
export type MovePlan = { changes: SortChange[]; open?: string } | { error: MoveError };
export type CategoryMove = { id: string; targetId: string; zone: DropZone };

export function buildTree(categories: readonly Category[]): CategoryTree {
  const nodes = new Map(categories.map((category) => [category.id, category]));
  const children = new Map<string | null, Category[]>();
  const ordered = [...categories].sort(
    (a, b) => a.sort - b.sort || a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  );
  for (const category of ordered) {
    const siblings = children.get(category.parentId) ?? [];
    siblings.push(category);
    children.set(category.parentId, siblings);
  }
  return { nodes, children };
}

export function subtreeHeight(tree: CategoryTree, id: string): number {
  const children = tree.children.get(id) ?? [];
  return 1 + Math.max(0, ...children.map((node) => subtreeHeight(tree, node.id)));
}

export function productTotal(tree: CategoryTree, id: string): number {
  const children = tree.children.get(id) ?? [];
  return (
    (tree.nodes.get(id)?.productCount ?? 0) +
    children.reduce((sum, node) => sum + productTotal(tree, node.id), 0)
  );
}

function ancestors(tree: CategoryTree, id: string | null): string[] {
  const path = new Set<string>();
  for (let current = id; current !== null && !path.has(current);) {
    path.add(current);
    current = tree.nodes.get(current)?.parentId ?? null;
  }
  return [...path];
}

export function parentProblem(
  tree: CategoryTree,
  parentId: string | null,
  id?: string,
): MoveError | undefined {
  const path = ancestors(tree, parentId);
  if (id !== undefined && path.includes(id)) {
    return 'cycle';
  }
  const height = id === undefined ? 1 : subtreeHeight(tree, id);
  return path.length + height > CATEGORY_MAX_DEPTH ? 'depth' : undefined;
}

export function matchingIds(
  tree: CategoryTree,
  query: string,
  isActive?: boolean,
): ReadonlySet<string> {
  const included = new Set<string>();
  for (const node of tree.nodes.values()) {
    if (isActive !== undefined && node.isActive !== isActive) {
      continue;
    }
    if (normalizeSearch(node.name).includes(query)) {
      for (const id of ancestors(tree, node.id)) {
        included.add(id);
      }
    }
  }
  return included;
}

type Visibility = { included?: ReadonlySet<string>; open: (id: string, depth: number) => boolean };

export function flattenTree(tree: CategoryTree, view: Visibility): CategoryRow[] {
  function walk(parent: string | null, depth: number): CategoryRow[] {
    const siblings = tree.children.get(parent) ?? [];
    return siblings.flatMap((category, index) => {
      const { id } = category;
      if (view.included && !view.included.has(id)) {
        return [];
      }
      const branch = tree.children.has(id);
      const expanded = branch && view.open(id, depth);
      const row = {
        id,
        category,
        depth,
        total: productTotal(tree, id),
        branch,
        expanded,
        index,
        siblings: siblings.length,
      };
      return expanded ? [row, ...walk(id, depth + 1)] : [row];
    });
  }
  return walk(null, 1);
}

function sortChanges(siblings: readonly Category[], parentId: string | null): SortChange[] {
  return siblings.flatMap((row, sort) => {
    if (row.parentId !== parentId) {
      return [{ id: row.id, parentId, sort }];
    }
    return row.sort === sort ? [] : [{ id: row.id, sort }];
  });
}

export function planMove(tree: CategoryTree, { id, targetId, zone }: CategoryMove): MovePlan {
  const source = tree.nodes.get(id);
  const target = tree.nodes.get(targetId);
  if (!source || !target) {
    return { changes: [] };
  }
  const parentId = zone === 'into' ? target.id : target.parentId;
  if (ancestors(tree, targetId).includes(id)) {
    return { error: 'cycle' };
  }
  const error = parentProblem(tree, parentId, id);
  if (error) {
    return { error };
  }
  const siblings = (tree.children.get(parentId) ?? []).filter((row) => row.id !== id);
  const targetIndex = siblings.findIndex((row) => row.id === target.id);
  const index = zone === 'into' ? siblings.length : targetIndex + Number(zone === 'after');
  siblings.splice(index, 0, source);
  return { changes: sortChanges(siblings, parentId), open: zone === 'into' ? targetId : undefined };
}

export function siblingMove(
  tree: CategoryTree,
  row: CategoryRow,
  zone: 'before' | 'after',
): CategoryMove | undefined {
  const step = zone === 'before' ? -1 : 1;
  const target = tree.children.get(row.category.parentId)?.[row.index + step];
  return target ? { id: row.id, targetId: target.id, zone } : undefined;
}
