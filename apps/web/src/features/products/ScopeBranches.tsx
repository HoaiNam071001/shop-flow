import {
  BRANCHES_PER_SCOPE_MAX,
  isSoldAtBranch,
  type Branch,
  type ProductScope,
} from '@shopflow/contracts';
import { Badge, Button, Checkbox, SearchField } from '@shopflow/ui';
import { useState, type ReactNode } from 'react';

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
): ReactNode {
  const checked = value.branchIds.includes(branch.id);
  const sells = isSoldAtBranch(value, branch.id);
  return (
    <div key={branch.id} className={styles.branch}>
      <div>
        <Checkbox
          label={branch.name}
          checked={checked}
          disabled={!checked && value.branchIds.length >= BRANCHES_PER_SCOPE_MAX}
          onChange={() => {
            const ids = checked
              ? value.branchIds.filter((id) => id !== branch.id)
              : [...value.branchIds, branch.id];
            change({ ...value, branchIds: ids });
          }}
        />
        {branch.address ? <small className="sf-hint">{branch.address}</small> : null}
      </div>
      <Badge tone={sells ? 'success' : 'neutral'}>
        {t(sells ? 'products.sell' : 'products.noSell')}
      </Badge>
    </div>
  );
}

function selectionActions(
  value: ProductScope,
  all: string[],
  onChange: Props['onChange'],
): ReactNode {
  return (
    <div className={styles.toolbar}>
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
    </div>
  );
}

export function ScopeBranches({ branches, value, disabled, onChange }: Props): ReactNode {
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
    <fieldset className={styles.picker} disabled={disabled}>
      <legend>
        {t(value.mode === 'only' ? 'products.scopePickOnly' : 'products.scopePickExcept')}
      </legend>
      {selectionActions(value, all, onChange)}
      {branches.length > SEARCH_THRESHOLD ? (
        <SearchField
          label={t('products.branchSearch')}
          placeholder={t('products.branchPlaceholder')}
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
          }}
        />
      ) : null}
      <div className={styles.branches}>
        {matching.map((branch) => branchRow(branch, value, onChange))}
        {matching.length === 0 ? <p role="status">{t('products.noBranches')}</p> : null}
      </div>
    </fieldset>
  );
}
