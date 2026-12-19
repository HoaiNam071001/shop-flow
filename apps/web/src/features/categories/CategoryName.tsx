import { IconButton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { tf } from '@/i18n';

import styles from './categories.module.css';
import type { CategoryRow } from './category-tree';

type Props = {
  row: CategoryRow;
  onOpen: () => void;
  onToggle: () => void;
  filtered: boolean;
  busy: boolean;
};

export function CategoryName({ row, onOpen, onToggle, filtered, busy }: Props): ReactNode {
  const { category, depth, branch, expanded } = row;
  return (
    <div
      className={styles.treeName}
      style={{ paddingInlineStart: `calc(${String(depth - 1)} * var(--space-5))` }}
    >
      {branch ? (
        <IconButton
          icon="chevron-right"
          className={styles.caret}
          label={tf('categories.toggleBranch', { name: category.name })}
          variant="ghost"
          size="sm"
          aria-expanded={expanded}
          disabled={filtered}
          onClick={onToggle}
        />
      ) : (
        <span className={styles.leaf} aria-hidden="true" />
      )}
      <button
        type="button"
        className={category.isActive ? styles.name : styles.inactiveName}
        disabled={busy}
        onClick={onOpen}
      >
        {category.name}
      </button>
    </div>
  );
}
