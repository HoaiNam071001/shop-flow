import { IconButton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { tf } from '@/i18n';

import styles from './modifier-groups.module.css';

const DIRECTIONS = [
  { offset: -1, icon: 'arrow-up', label: 'modifierGroups.up' },
  { offset: 1, icon: 'arrow-down', label: 'modifierGroups.down' },
] as const;
export type Offset = (typeof DIRECTIONS)[number]['offset'];

type Props = {
  name: string;
  index: number;
  length: number;
  busy: boolean;
  move: (offset: Offset, button: HTMLButtonElement) => void;
};

export function OrderButtons({ name, index, length, busy, move }: Props): ReactNode {
  return (
    <span className={styles.orderButtons}>
      {DIRECTIONS.map(({ offset, icon, label }) => {
        const target = index + offset;
        const disabled = busy || target < 0 || target >= length;
        return (
          <IconButton
            key={offset}
            icon={icon}
            label={tf(label, { name })}
            size="sm"
            aria-disabled={disabled}
            onClick={(event) => {
              if (!disabled) {
                move(offset, event.currentTarget);
              }
            }}
          />
        );
      })}
    </span>
  );
}
