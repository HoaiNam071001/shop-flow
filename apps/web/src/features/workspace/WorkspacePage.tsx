import type { Branch } from '@shopflow/contracts';
import { Avatar, Button } from '@shopflow/ui';
import { type ReactNode, useEffect, useRef } from 'react';

import { CenterCard } from '@/components/CenterCard';
import { t, tf } from '@/i18n';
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
  current?: { branchId: string; space: string; remembered: boolean };
  /**
   * Enter at once when there is only one branch and one workspace. Off when the user opened this
   * screen on purpose ("change workspace"), so it does not bounce them straight back.
   */
  autoEnter: boolean;
  onEnter: (entry: WorkspaceEntry) => void;
  onSignOut: () => void;
  corner?: ReactNode;
};

function titleFor(list: readonly Branch[] | undefined): string {
  if (list?.length === 0) {
    return t('workspace.titleNone');
  }
  const only = list?.length === 1 ? list[0] : undefined;
  return only ? tf('workspace.titleOne', { branch: only.name }) : t('workspace.title');
}

/** The single workspace to enter when there is nothing to choose, otherwise undefined. */
function onlyChoice(list: readonly Branch[] | undefined, spacesIn: WorkspacePageProps['spacesIn']) {
  const only = list?.length === 1 ? list[0] : undefined;
  const spaces = only ? spacesIn(only.id) : [];
  return only && spaces.length === 1 && spaces[0]
    ? { branchId: only.id, space: spaces[0].value }
    : undefined;
}

/** Enters the only workspace once. Navigation is the external system this effect syncs with. */
function useAutoEnter(entry: WorkspaceEntry | undefined, onEnter: WorkspacePageProps['onEnter']) {
  const entered = useRef(false);
  useEffect(() => {
    if (entry && !entered.current) {
      entered.current = true;
      onEnter(entry);
    }
  }, [entry, onEnter]);
}

/** C02: choose the branch and workspace. Skipped when there is only one of each. */
export function WorkspacePage(props: WorkspacePageProps): ReactNode {
  const { user, token, spacesIn, current, onEnter, onSignOut, corner } = props;
  const branches = useBranches({ token, userId: user.id });
  const single = props.autoEnter ? onlyChoice(branches.data, spacesIn) : undefined;
  useAutoEnter(single && { ...single, remember: current?.remembered === true }, onEnter);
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
          initialRemember={current?.remembered}
          onEnter={onEnter}
        />
      ) : null}
      <p className={styles.footer}>{t('workspace.skipHint')}</p>
    </CenterCard>
  );
}
