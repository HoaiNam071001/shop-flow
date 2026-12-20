import type { Category, ProductScope, ProductStatus } from '@shopflow/contracts';

import { t, tf } from '@/i18n';

export const EMPTY = '';
export const ALL_SCOPE: ProductScope = { mode: 'all', branchIds: [] };
export const HAS_OPTIONS = 'has_options';

export function categoryOptions(categories: Category[]): { value: string; label: string }[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  function path(category: Category, seen: Set<string>): string {
    const parent = category.parentId ? byId.get(category.parentId) : undefined;
    if (!parent || seen.has(parent.id)) {
      return category.name;
    }
    seen.add(category.id);
    return tf('products.categoryPath', { parent: path(parent, seen), child: category.name });
  }
  return categories.map((category) => ({
    value: category.id,
    label: path(category, new Set([category.id])),
  }));
}

export function productStatusLabel(status: ProductStatus): string {
  return t(status === 'draft' ? 'products.draft' : status);
}
