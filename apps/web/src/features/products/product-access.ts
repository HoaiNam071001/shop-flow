import type { ProductScope } from '@shopflow/contracts';
import type { ReactNode } from 'react';

export type ProductAccess = {
  token: string;
  userId: string;
  manage: boolean;
  /** Undefined represents organization-wide access. */
  scopeBranches?: readonly string[];
  viewBranches?: readonly string[];
};

export type ProductFrame = (
  actions: ReactNode,
  content: ReactNode,
  page?: {
    title: string;
    crumb: ReactNode;
    contentLayout?: 'flush';
  },
) => ReactNode;

export function mayEditScope(access: ProductAccess, scope: ProductScope): boolean {
  const { scopeBranches } = access;
  return (
    access.manage &&
    (scopeBranches === undefined ||
      (scope.mode === 'only' && scope.branchIds.every((id) => scopeBranches.includes(id))))
  );
}
