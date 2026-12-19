import type { Branch } from '@shopflow/contracts';
import { Button, Checkbox } from '@shopflow/ui';
import { type ReactNode, type SyntheticEvent, useState } from 'react';

import { t } from '@/i18n';
import { normalizeSearch } from '@/lib/normalize-search';

import { BranchFieldset } from './BranchFieldset';
import { type Choice } from './ChoiceCards';
import { SpaceFieldset } from './SpaceFieldset';
import styles from './workspace.module.css';

export type WorkspaceEntry = { branchId: string; space: string; remember: boolean };

type WorkspaceFormProps = {
  branches: readonly Branch[];
  spacesIn: (branchId: string) => Choice[];
  initial?: { branchId: string; space: string };
  /** Start with "remember on this device" ticked when the current choice already is. */
  initialRemember?: boolean;
  onEnter: (entry: WorkspaceEntry) => void;
};

function useSelection({ branches, spacesIn, initial }: WorkspaceFormProps) {
  const [query, setQuery] = useState('');
  const [branchId, setBranchId] = useState(initial?.branchId ?? branches[0]?.id);
  const [space, setSpace] = useState(initial?.space);
  const matches = branches.filter((branch) =>
    normalizeSearch(branch.name).includes(normalizeSearch(query)),
  );
  const branch = matches.find((item) => item.id === branchId) ?? matches[0];
  const spaces = branch ? spacesIn(branch.id) : [];
  const chosenSpace = spaces.find((item) => item.value === space) ?? spaces[0];
  return { query, setQuery, setBranchId, setSpace, matches, branch, spaces, chosenSpace };
}

/** C02 form: pick a branch (when there are several) and a workspace in it. */
export function WorkspaceForm(props: WorkspaceFormProps): ReactNode {
  const { branches, onEnter } = props;
  const selection = useSelection(props);
  const { branch, spaces, chosenSpace } = selection;
  const [remember, setRemember] = useState(props.initialRemember === true);
  function submit(event: SyntheticEvent): void {
    event.preventDefault();
    if (branch && chosenSpace) {
      onEnter({ branchId: branch.id, space: chosenSpace.value, remember });
    }
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      {branches.length > 1 ? (
        <BranchFieldset
          total={branches.length}
          matches={selection.matches}
          query={selection.query}
          onQuery={selection.setQuery}
          value={branch?.id}
          onChange={selection.setBranchId}
        />
      ) : null}
      {branch ? (
        <SpaceFieldset spaces={spaces} value={chosenSpace?.value} onChange={selection.setSpace} />
      ) : null}
      <Checkbox
        label={t('workspace.remember')}
        checked={remember}
        onChange={(event) => {
          setRemember(event.target.checked);
        }}
      />
      <Button type="submit" variant="primary" size="lg" block disabled={!chosenSpace}>
        {t('workspace.enter')}
      </Button>
    </form>
  );
}
