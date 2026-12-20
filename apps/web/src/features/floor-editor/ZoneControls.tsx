import { FLOOR_ZONES_MAX } from '@shopflow/contracts';
import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './floor-editor.module.css';
import type { FloorZone } from './floor-geometry';
import type { FloorHistory } from './use-floor-history';
import type { ZoneAction } from './zone-settings';

type Props = {
  zone?: FloorZone;
  history: FloorHistory;
  open: (action: ZoneAction) => void;
  step: (direction: 'undo' | 'redo') => void;
  disabled: boolean;
};

function zoneButtons({ zone, history, open, disabled }: Props): ReactNode {
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled || history.zones.length >= FLOOR_ZONES_MAX}
        onClick={() => {
          open('add');
        }}
      >
        {t('floor.addZone')}
      </Button>
      {zone && (
        <>
          <Button
            size="sm"
            variant="secondary"
            disabled={disabled}
            onClick={() => {
              open('rename');
            }}
          >
            {t('floor.rename')}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={disabled}
            onClick={() => {
              open('size');
            }}
          >
            {tf('floor.grid', { width: zone.width, height: zone.height })}
          </Button>
        </>
      )}
    </>
  );
}

export function ZoneControls(props: Props): ReactNode {
  const { history, step, disabled } = props;
  return (
    <div className={styles.tabs}>
      {zoneButtons(props)}
      <div className={styles.spacer} />
      <Button
        size="sm"
        variant="ghost"
        disabled={disabled || !history.canUndo}
        onClick={() => {
          step('undo');
        }}
      >
        {t('floor.undo')}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={disabled || !history.canRedo}
        onClick={() => {
          step('redo');
        }}
      >
        {t('floor.redo')}
      </Button>
    </div>
  );
}
