import {
  BRANCHES_PER_SCOPE_MAX,
  isSoldAtBranch,
  type Branch,
  type ProductScope,
} from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import { useId, useState, type ReactNode } from 'react';

import { SettingsLink } from '@/components/SettingsLink';
import { t } from '@/i18n';
import { normalizeSearch } from '@/lib/normalize-search';

import { productLinks } from './product-links';
import styles from './scope.module.css';

const SEARCH_THRESHOLD = 6;

type Props = {
  branches: Branch[];
  value: ProductScope;
  disabled?: boolean;
  onChange: (value: ProductScope) => void;
};

function branchRow(
  branch: Pick<Branch, 'id' | 'name' | 'address'>,
  value: ProductScope,
  change: Props['onChange'],
  baseId: string,
): ReactNode {
  const checked = value.branchIds.includes(branch.id);
  const sells = isSoldAtBranch(value, branch.id);
  const addressId = `${baseId}-${branch.id}`;
  return (
    <label key={branch.id} className={styles.branch}>
      <input
        type="checkbox"
        aria-label={branch.name}
        aria-describedby={branch.address ? addressId : undefined}
        checked={checked}
        disabled={!checked && value.branchIds.length >= BRANCHES_PER_SCOPE_MAX}
        onChange={() => {
          const ids = checked
            ? value.branchIds.filter((id) => id !== branch.id)
            : [...value.branchIds, branch.id];
          change({ ...value, branchIds: ids });
        }}
      />
      <span className={styles.address}>
        <strong>{branch.name}</strong>
        {branch.address ? <small id={addressId}>{branch.address}</small> : null}
      </span>
      <span className={styles.tag} data-selling={sells} aria-hidden="true">
        {t(sells ? 'products.sell' : 'products.noSell')}
      </span>
    </label>
  );
}

function selectionActions(
  value: ProductScope,
  all: string[],
  onChange: Props['onChange'],
): ReactNode {
  return (
    <>
      <SettingsLink link={productLinks.branches} />
      <Button
        size="sm"
        variant="ghost"
        disabled={all.length > BRANCHES_PER_SCOPE_MAX}
        onClick={() => {
          onChange({ ...value, branchIds: all });
        }}
      >
        {t('products.selectAll')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          onChange({ ...value, branchIds: [] });
        }}
      >
        {t('products.clear')}
      </Button>
    </>
  );
}

export function ScopeBranches({ branches, value, disabled, onChange }: Props): ReactNode {
  const id = useId();
  const [query, setQuery] = useState('');
  const unknown = value.branchIds.filter((id) => !branches.some((branch) => branch.id === id));
  const eligible = [
    ...branches,
    ...unknown.map((id) => ({ id, name: t('products.scopeUnknown'), address: undefined })),
  ];
  const matching = eligible.filter(({ name, address }) =>
    [name, address ?? ''].some((text) => normalizeSearch(text).includes(normalizeSearch(query))),
  );
  const all = [...new Set([...value.branchIds, ...eligible.map(({ id }) => id)])];
  return (
    <fieldset className={styles.picker} disabled={disabled} aria-labelledby={id}>
      <div className={styles.toolbar}>
        <strong id={id}>
          {t(value.mode === 'only' ? 'products.scopePickOnly' : 'products.scopePickExcept')}
        </strong>
        {selectionActions(value, all, onChange)}
      </div>
      {branches.length > SEARCH_THRESHOLD ? (
        <label className={styles.search}>
          {t('products.branchSearch')}
          <input
            type="search"
            placeholder={t('products.branchPlaceholder')}
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
            }}
          />
        </label>
      ) : null}
      {matching.length ? (
        <div className={styles.branches}>
          {matching.map((branch) => branchRow(branch, value, onChange, id))}
        </div>
      ) : (
        <p className={styles.empty} role="status">
          {t('products.noBranches')}
        </p>
      )}
    </fieldset>
  );
}
