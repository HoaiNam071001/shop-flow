import { Icon, Menu } from '@shopflow/ui';
import { type ReactNode } from 'react';

import { tf } from '@/i18n';

import styles from './admin-shell.module.css';

export type ShellBranch = { id: string; name: string };

type BranchSwitcherProps = {
  branches: readonly ShellBranch[];
  current: ShellBranch | undefined;
  onChange: (branchId: string) => void;
};

/** The branch the admin works in. A menu only when there is another branch to pick. */
export function BranchSwitcher({ branches, current, onChange }: BranchSwitcherProps): ReactNode {
  if (!current) {
    return null;
  }
  const others = branches.filter((branch) => branch.id !== current.id);
  if (others.length === 0) {
    return (
      <span className={styles.branchChip}>
        <Icon name="store" />
        {current.name}
      </span>
    );
  }
  return (
    <Menu
      label={tf('shell.branch', { name: current.name })}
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
