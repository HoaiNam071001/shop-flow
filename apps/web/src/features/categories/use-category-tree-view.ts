import { useState } from 'react';

import { normalizeSearch } from '@/lib/normalize-search';

import { flattenTree, matchingIds, type CategoryRow, type CategoryTree } from './category-tree';

export const STATUSES = {
  active: { label: 'categories.active', isActive: true },
  off: { label: 'categories.off', isActive: false },
  all: { label: 'categories.all', isActive: undefined },
} as const;

type Status = keyof typeof STATUSES;
type TreeView = {
  rows: CategoryRow[];
  filtered: boolean;
  dragFiltered: boolean;
  allOpen: boolean;
  hasBranches: boolean;
  search: (value: string) => void;
  setInput: (value: string) => void;
  status: Status;
  setStatus: (status: Status) => void;
  toggle: (row: CategoryRow) => void;
  toggleAll: () => void;
  openBranch: (id: string) => void;
};

export function useCategoryTreeView(tree: CategoryTree): TreeView {
  const [status, setStatus] = useState<Status>('all');
  const [input, setInput] = useState('');
  const [query, search] = useState('');
  const [branches, setBranches] = useState<ReadonlyMap<string, boolean>>(new Map());
  const filtered = query !== '' || status !== 'all';
  const included = filtered ? matchingIds(tree, query, STATUSES[status].isActive) : undefined;
  const open = (id: string, depth: number): boolean => branches.get(id) ?? depth === 1;
  const rows = flattenTree(tree, { included, open: filtered ? () => true : open });
  const allBranches = flattenTree(tree, { open: () => true }).filter((row) => row.branch);
  const allOpen = allBranches.every((row) => open(row.id, row.depth));
  const setBranch = (id: string, expanded: boolean): void => {
    setBranches((previous) => new Map(previous).set(id, expanded));
  };
  return {
    rows,
    filtered,
    dragFiltered: input !== '' || filtered,
    allOpen,
    hasBranches: allBranches.length > 0,
    search: (value) => {
      search(normalizeSearch(value));
    },
    setInput: (value) => {
      setInput(normalizeSearch(value));
    },
    status,
    setStatus,
    toggle: (row) => {
      setBranch(row.id, !row.expanded);
    },
    toggleAll: () => {
      setBranches(new Map(allBranches.map(({ id }) => [id, !allOpen])));
    },
    openBranch: (id) => {
      setBranch(id, true);
    },
  };
}
