import type { Branch } from '@shopflow/contracts';
import { Avatar, Button } from '@shopflow/ui';
import { type ReactNode, useEffect } from 'react';

import { CenterCard } from '@/components/CenterCard';
import { t } from '@/i18n';
import { useBranches } from '@/lib/branches';

import { BranchesStatus } from './BranchesStatus';
import { type Choice } from './ChoiceCards';
import { WorkspaceForm, type WorkspaceEntry } from './WorkspaceForm';
import styles from './workspace.module.css';

type WorkspacePageProps = {
  user: { id: string; displayName: string };
  token: string;
  /** The workspaces the user may open in a branch. */
  spacesIn: (branchId: string) => Choice[];
  current?: { branchId: string; space: string };
  onEnter: (entry: WorkspaceEntry) => void;
  onSignOut: () => void;
  corner?: ReactNode;
};

function titleFor(list: readonly Branch[] | undefined): string {
  if (list?.length === 0) {
    return t('workspace.titleNone');
  }
  const only = list?.length === 1 ? list[0] : undefined;
  return only ? t('workspace.titleOne').replace('{branch}', only.name) : t('workspace.title');
}

/** The single workspace to enter when there is nothing to choose, otherwise undefined. */
function onlyChoice(list: readonly Branch[] | undefined, spacesIn: WorkspacePageProps['spacesIn']) {
  const only = list?.length === 1 ? list[0] : undefined;
  const spaces = only ? spacesIn(only.id) : [];
  return only && spaces.length === 1 && spaces[0]
    ? { branchId: only.id, space: spaces[0].value }
    : undefined;
}

/** C02: choose the branch and workspace. Skipped when there is only one of each. */
export function WorkspacePage(props: WorkspacePageProps): ReactNode {
  const { user, token, spacesIn, current, onEnter, onSignOut, corner } = props;
  const branches = useBranches({ token, userId: user.id });
  const single = onlyChoice(branches.data, spacesIn);
  const singleBranch = single?.branchId;
  const singleSpace = single?.space;
  // Nothing to choose: go straight in. Navigation is the external system this effect syncs.
  useEffect(() => {
    if (singleBranch && singleSpace) {
      onEnter({ branchId: singleBranch, space: singleSpace, remember: false });
    }
  }, [singleBranch, singleSpace, onEnter]);
  return (
    <CenterCard title={titleFor(branches.data)} wide corner={corner}>
      <div className={styles.account}>
        <Avatar name={user.displayName} />
        <div className={styles.greeting}>
          {t('workspace.hello')} <b>{user.displayName}</b>
        </div>
        <Button variant="ghost" onClick={onSignOut}>
          {t('auth.logout')}
        </Button>
      </div>
      <BranchesStatus query={branches} />
      {branches.data && branches.data.length > 0 && !single ? (
        <WorkspaceForm
          branches={branches.data}
          spacesIn={spacesIn}
          initial={current}
          onEnter={onEnter}
        />
      ) : null}
      <p className={styles.footer}>{t('workspace.skipHint')}</p>
    </CenterCard>
  );
}
