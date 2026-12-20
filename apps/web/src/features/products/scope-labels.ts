import {
  BRANCHES_PER_SCOPE_MAX,
  soldBranchIds,
  type Branch,
  type ProductScope,
} from '@shopflow/contracts';

import { t, tf } from '@/i18n';

export const scopeModes = {
  all: { label: 'products.scopeAllMode', hint: 'products.scopeAllHint', icon: 'store' },
  only: { label: 'products.scopeOnlyMode', hint: 'products.scopeOnlyHint', icon: 'check' },
  except: { label: 'products.scopeExceptMode', hint: 'products.scopeExceptHint', icon: 'close' },
} as const;

export function scopeIssue(scope: ProductScope): string | undefined {
  if (scope.branchIds.length > BRANCHES_PER_SCOPE_MAX) {
    return tf('products.scopeLimit', { max: BRANCHES_PER_SCOPE_MAX });
  }
  if (scope.mode !== 'all' && scope.branchIds.length === 0) {
    return t(scope.mode === 'only' ? 'products.scopeNeedOnly' : 'products.scopeNeedExcept');
  }
  return undefined;
}

export function scopeLabel(
  scope: ProductScope,
  branches: Branch[],
): { title: string; sub?: string } {
  const total = branches.length;
  if (scope.mode === 'all') {
    return { title: tf('products.scopeAll', { count: total }) };
  }
  const names = scope.branchIds.map(
    (id) => branches.find((branch) => branch.id === id)?.name ?? t('products.scopeUnknown'),
  );
  const list = new Intl.ListFormat('vi', { style: 'short' }).format(names);
  if (scope.mode === 'except') {
    return {
      title: tf('products.scopeExcept', { count: names.length }),
      sub: tf('products.scopeExcluded', { names: list }),
    };
  }
  const sold = soldBranchIds(
    scope,
    branches.map(({ id }) => id),
  ).length;
  const only = names.length === 1 ? names[0] : undefined;
  return {
    title: only ?? tf('products.scopeOnly', { count: sold, total }),
    sub: only ? undefined : list,
  };
}
