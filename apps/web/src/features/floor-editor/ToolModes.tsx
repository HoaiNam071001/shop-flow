import { Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import styles from './floor-editor.module.css';
import { FLOOR_MODES, type FloorMode } from './floor-modes';

type Props = {
  value: FloorMode;
  choose: (mode: FloorMode) => void;
  resume?: () => void;
  disabled: boolean;
};

export function ToolModes({ value, choose, resume, disabled }: Props): ReactNode {
  return (
    <>
      <nav className={styles.tabs} aria-label={t('floor.tools')}>
        {FLOOR_MODES.map(({ mode, label }) => (
          <Button
            key={mode}
            size="sm"
            variant="ghost"
            aria-pressed={value === mode}
            disabled={disabled}
            onClick={() => {
              choose(mode);
            }}
          >
            {t(label)}
          </Button>
        ))}
      </nav>
      <div className={styles.hint}>
        <span>{t(FLOOR_MODES.find(({ mode }) => mode === value)?.hint ?? 'floor.selectHint')}</span>
        {resume && (
          <Button size="sm" variant="secondary" disabled={disabled} onClick={resume}>
            {t('floor.details')}
          </Button>
        )}
      </div>
    </>
  );
}
