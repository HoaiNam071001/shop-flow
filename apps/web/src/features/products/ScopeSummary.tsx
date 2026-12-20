import { soldBranchIds, type Branch, type ProductScope } from '@shopflow/contracts';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { scopeIssue } from './scope-labels';
import styles from './scope.module.css';

export function ScopeSummary({
  value,
  branches,
}: {
  value: ProductScope;
  branches: Branch[];
}): ReactNode {
  const error = scopeIssue(value);
  const selling = soldBranchIds(
    value,
    branches.map(({ id }) => id),
  );
  return (
    <div className={styles.summary} data-error={Boolean(error)} role="status">
      {error ? (
        <span>
          <strong>{t('products.scopeNoSelection')}</strong>
          <small>{error}</small>
        </span>
      ) : (
        <>
          <strong>
            {tf('products.scopeCount', { count: selling.length, total: branches.length })}
          </strong>
          <span>
            <strong>{t('products.scopeSold')}</strong>
            <small>
              {t(value.mode === 'only' ? 'products.scopeFutureOff' : 'products.scopeFutureOn')}
            </small>
          </span>
        </>
      )}
    </div>
  );
}
