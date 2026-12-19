import { Button, IconButton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf, type MessageKey } from '@/i18n';

import styles from './product-types.module.css';

export type MoveControls = { up?: () => void; down?: () => void };

type Props = {
  name: string;
  move: MoveControls;
  action: { label: MessageKey; run: () => void };
};

export function AttributeOrder({ name, move, action }: Props): ReactNode {
  return (
    <div className={styles.line}>
      <div className={styles.order}>
        <IconButton
          icon="chevron-down"
          className={styles.up}
          size="sm"
          label={tf('productTypes.moveUp', { name })}
          disabled={!move.up}
          onClick={move.up}
        />
        <IconButton
          icon="chevron-down"
          size="sm"
          label={tf('productTypes.moveDown', { name })}
          disabled={!move.down}
          onClick={move.down}
        />
      </div>
      <span className={styles.spacer} />
      <Button size="sm" variant="ghost" onClick={action.run}>
        {t(action.label)}
      </Button>
    </div>
  );
}
