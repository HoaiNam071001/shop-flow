import { type ReactNode } from 'react';

import { t, tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { FloorShape } from './FloorShape';
import styles from './floor-editor.module.css';
import { cellKey, inGrid, type FloorTable, type FloorZone } from './floor-geometry';
import { DECOR_LABELS } from './floor-modes';
import { useFloorPointer, type FloorPreview } from './use-floor-pointer';

type Props = Omit<Parameters<typeof useFloorPointer>[0], 'zone'> & {
  zone: FloorZone;
  choose: (table: FloorTable) => void;
};

function floorStyle({ width, height }: FloorZone): React.CSSProperties {
  const percent = 100;
  return {
    gridTemplateColumns: `repeat(${String(width)}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${String(height)}, minmax(0, 1fr))`,
    aspectRatio: `${String(width)} / ${String(height)}`,
    backgroundSize: `${String(percent / width)}% ${String(percent / height)}%`,
    minWidth: `calc(${String(width)} * var(--size-touch))`,
  };
}

function Ghost({ zone, preview }: { zone: FloorZone; preview?: FloorPreview }): ReactNode {
  return (
    preview && (
      <FloorShape
        cells={preview.cells.filter((cell) => inGrid(zone, cell))}
        tone={preview.error ? 'invalid' : 'ghost'}
      />
    )
  );
}

export function FloorBoard({ choose, ...props }: Props): ReactNode {
  const { zone, mode, draft, enabled } = props;
  const { preview, handlers } = useFloorPointer(props);
  const interactive = enabled && mode !== 'pan';
  const ghost =
    preview ?? (draft && draft.cells !== draft.table?.cells ? { cells: draft.cells } : undefined);
  return (
    <section className={styles.viewport} aria-label={zone.name}>
      <div
        className={cx(styles.grid, interactive && styles.interactive)}
        style={floorStyle(zone)}
        {...handlers}
      >
        {zone.tables.map((value) => (
          <FloorShape
            key={value.key ?? value.id ?? value.code}
            cells={value.cells}
            tone="table"
            table={{
              value,
              active: value === draft?.table,
              choose: enabled
                ? () => {
                    choose(value);
                  }
                : undefined,
            }}
            caption={
              <>
                <strong>{value.code}</strong>
                <span>{tf('floor.seatCount', { count: value.seats })}</span>
              </>
            }
          />
        ))}
        {zone.decor.map(({ kind, cells }) => (
          <FloorShape
            key={cells.map(cellKey).join(';')}
            tone={kind}
            cells={cells}
            caption={t(DECOR_LABELS[kind])}
          />
        ))}
        <Ghost zone={zone} preview={ghost} />
      </div>
    </section>
  );
}
