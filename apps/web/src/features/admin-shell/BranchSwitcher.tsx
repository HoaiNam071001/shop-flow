import { Icon, Menu } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './admin-shell.module.css';

export type ShellBranch = { id: string; name: string };

type BranchSwitcherProps = {
  branches: readonly ShellBranch[];
  current: ShellBranch | undefined;
  onChange: (branchId: string) => void;
};

/** The branch the admin works in. A menu only when there is more than one to pick. */
export function BranchSwitcher({ branches, current, onChange }: BranchSwitcherProps): ReactNode {
  const others = branches.filter((branch) => branch.id !== current?.id);
  if (others.length === 0) {
    return (
      <span className={styles.branchChip}>
        <Icon name="store" />
        {current?.name ?? t('loading')}
      </span>
    );
  }
  return (
    <Menu
      label={`${t('shell.branch')}: ${current?.name ?? ''}`}
      variant="secondary"
      size="sm"
      items={others.map((branch) => ({
        label: branch.name,
        icon: 'store' as const,
        onSelect: () => {
          onChange(branch.id);
        },
      }))}
    />
  );
}
