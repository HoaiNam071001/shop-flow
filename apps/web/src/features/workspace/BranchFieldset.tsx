import type { Branch } from '@shopflow/contracts';
import { SearchField } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import { ChoiceCards } from './ChoiceCards';
import styles from './workspace.module.css';

/** The branch search shows from this many branches up, as approved in the C02 mock. */
export const SEARCH_THRESHOLD = 3;

type BranchFieldsetProps = {
  total: number;
  matches: readonly Branch[];
  query: string;
  onQuery: (query: string) => void;
  value: string | undefined;
  onChange: (branchId: string) => void;
};

/** C02 branch cards, with a search once there are enough branches to need one. */
export function BranchFieldset(props: BranchFieldsetProps): ReactNode {
  const { total, matches, query, onQuery, value, onChange } = props;
  return (
    <fieldset className={styles.fieldset}>
      <legend>{t('workspace.branch')}</legend>
      {total >= SEARCH_THRESHOLD ? (
        <SearchField
          label={t('workspace.search')}
          value={query}
          onChange={(event) => {
            onQuery(event.target.value);
          }}
        />
      ) : null}
      <ChoiceCards
        name="branch"
        choices={matches.map((item) => ({ value: item.id, label: item.name }))}
        value={value}
        onChange={onChange}
      />
      {matches.length === 0 ? (
        <p className={styles.empty} role="status">
          {t('workspace.noMatch')}
        </p>
      ) : null}
    </fieldset>
  );
}
