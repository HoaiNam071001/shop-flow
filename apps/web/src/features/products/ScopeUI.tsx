import { PRODUCT_SCOPE_MODES, type Branch, type ProductScope } from '@shopflow/contracts';
import { Icon } from '@shopflow/ui';
import { useId, type ReactNode } from 'react';

import { t } from '@/i18n';

import { ScopeBranches } from './ScopeBranches';
import { ScopeSummary } from './ScopeSummary';
import { scopeModes } from './scope-labels';
import styles from './scope.module.css';

type Props = {
  value: ProductScope;
  branches: Branch[];
  disabled?: boolean;
  allowedBranches?: readonly string[];
  onChange: (value: ProductScope) => void;
};

export function ScopeUI({
  value,
  branches,
  disabled,
  allowedBranches,
  onChange,
}: Props): ReactNode {
  const name = useId();
  const editableBranches =
    allowedBranches === undefined
      ? branches
      : branches.filter(({ id }) => allowedBranches.includes(id));
  return (
    <div className={styles.scope}>
      <div role="radiogroup" aria-label={t('products.scope')} className={styles.modes}>
        {PRODUCT_SCOPE_MODES.map((mode) => {
          const { label, hint, icon } = scopeModes[mode];
          return (
            <label key={mode} className={styles.mode}>
              <input
                type="radio"
                name={name}
                checked={value.mode === mode}
                disabled={Boolean(disabled) || (allowedBranches !== undefined && mode !== 'only')}
                onChange={() => {
                  onChange({ mode, branchIds: mode === 'all' ? [] : value.branchIds });
                }}
              />
              <Icon name={icon} />
              <span>
                <strong>{t(label)}</strong>
                <small>{t(hint)}</small>
              </span>
            </label>
          );
        })}
      </div>
      {allowedBranches !== undefined ? <small>{t('products.scopeRestricted')}</small> : null}
      {value.mode !== 'all' ? (
        <ScopeBranches
          branches={editableBranches}
          value={value}
          onChange={onChange}
          disabled={disabled}
        />
      ) : null}
      <ScopeSummary value={value} branches={branches} />
    </div>
  );
}
