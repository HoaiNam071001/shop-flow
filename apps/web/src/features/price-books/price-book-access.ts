import type { Branch } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

export type PriceBookAccess = {
  token: string;
  userId: string;
  manage: boolean;
  branches: readonly Branch[];
  currentBranch: string;
  writeBranches?: readonly string[];
  viewBranches?: readonly string[];
};
export type PriceBookFrame = (
  actions: ReactNode,
  content: ReactNode,
  page?: { title: string; crumb: ReactNode },
) => ReactNode;

export function canEditBook(access: PriceBookAccess, branchId: string | null): boolean {
  return (
    access.manage &&
    (access.writeBranches === undefined ||
      (branchId !== null && access.writeBranches.includes(branchId)))
  );
}
export function branchOptions(
  access: PriceBookAccess,
  mode: 'read' | 'write',
): { value: string; label: string }[] {
  const ids = mode === 'write' ? access.writeBranches : access.viewBranches;
  return access.branches
    .filter(({ id }) => ids?.includes(id) ?? true)
    .map(({ id, name }) => ({ value: id, label: name }));
}
export const priceLinks = {
  branches: { href: ROUTES.branches, label: t('prices.manageBranches') },
  categories: { href: ROUTES.categories, label: t('prices.manageCategories') },
  products: { href: ROUTES.products, label: t('prices.manageProducts') },
};
