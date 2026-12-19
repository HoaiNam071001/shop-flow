import { IconButton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './categories.module.css';
import { siblingMove, type CategoryRow } from './category-tree';
import type { useCategoriesScreen } from './use-categories-screen';

type Props = {
  row: CategoryRow;
  state: ReturnType<typeof useCategoriesScreen>;
  draggable: boolean;
};
const CONTROLS = [
  { zone: 'before', icon: 'arrow-up', label: 'categories.moveUp' },
  { zone: 'after', icon: 'arrow-down', label: 'categories.moveDown' },
] as const;
const GRIP = '⠿';

export function CategoryOrder({ row, state, draggable }: Props): ReactNode {
  return (
    <div className={styles.order}>
      {draggable ? (
        <span className={styles.grip} aria-hidden="true" title={t('categories.drag')}>
          {GRIP}
        </span>
      ) : null}
      {CONTROLS.map(({ zone, icon, label }) => {
        const move = siblingMove(state.tree, row, zone);
        const disabled = !move || state.busy;
        return (
          <IconButton
            key={zone}
            icon={icon}
            size="sm"
            variant="ghost"
            label={tf(label, { name: row.category.name })}
            aria-disabled={disabled}
            onClick={(event) => {
              if (move && !disabled) {
                state.move(move, event.currentTarget);
              }
            }}
          />
        );
      })}
    </div>
  );
}
