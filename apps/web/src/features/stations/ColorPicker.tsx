import { STATION_COLOR_PRESETS } from '@shopflow/contracts';
import { useId, type ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { ColorDot } from './ColorDot';
import styles from './stations.module.css';

type Props = { value: string; onChange: (hex: string) => void; disabled: boolean };

/** Preset chips from the category tokens, plus "Màu khác" for any `#rrggbb`. */
export function ColorPicker({ value, onChange, disabled }: Props): ReactNode {
  const id = useId();
  const custom = !STATION_COLOR_PRESETS.some(({ hex }) => hex === value);
  return (
    <div className={styles.colorField} role="radiogroup" aria-labelledby={id}>
      <span id={id} className="sf-label">
        {t('stations.color')}
      </span>
      <div className={styles.swatches}>
        {STATION_COLOR_PRESETS.map(({ key, hex }) => (
          <label key={key} className={styles.swatch}>
            <input
              type="radio"
              name={id}
              value={hex}
              checked={value === hex}
              disabled={disabled}
              onChange={() => {
                onChange(hex);
              }}
            />
            <ColorDot color={hex} />
            {t(`stations.color.${key}`)}
          </label>
        ))}
        <label className={styles.swatch} data-checked={custom}>
          <input
            type="color"
            value={value}
            disabled={disabled}
            onChange={({ currentTarget }) => {
              onChange(currentTarget.value);
            }}
          />
          {custom ? tf('stations.color.customValue', { hex: value }) : t('stations.color.custom')}
        </label>
      </div>
    </div>
  );
}
