import { type FloorCell } from '@shopflow/contracts';
import { type CSSProperties, type ReactNode } from 'react';

import { tf } from '@/i18n';
import { cx } from '@/lib/cx';

import { captionBox } from './floor-caption';
import styles from './floor-editor.module.css';
import { bounds, cellKey, type Box, type FloorTable } from './floor-geometry';

type ShapeProps = {
  cells: FloorCell[];
  tone: 'table' | 'wall' | 'door' | 'bar' | 'ghost' | 'invalid';
  caption?: ReactNode;
  table?: { value: FloorTable; active: boolean; choose?: () => void };
};

function area({ x, y, w, h }: Box): string {
  return `${String(y + 1)} / ${String(x + 1)} / span ${String(h)} / span ${String(w)}`;
}

function borders(used: Set<string>, x: number, y: number): CSSProperties {
  return {
    borderTopWidth: used.has(cellKey([x, y - 1])) ? 0 : undefined,
    borderBottomWidth: used.has(cellKey([x, y + 1])) ? 0 : undefined,
    borderLeftWidth: used.has(cellKey([x - 1, y])) ? 0 : undefined,
    borderRightWidth: used.has(cellKey([x + 1, y])) ? 0 : undefined,
  };
}

function shapeContents(cells: FloorCell[], box: Box, caption: ReactNode): ReactNode {
  const used = new Set(cells.map(cellKey));
  const labelBox = caption === undefined ? undefined : captionBox(cells);
  return (
    <>
      {cells.map(([x, y]) => (
        <i
          key={cellKey([x, y])}
          aria-hidden="true"
          className={styles.cell}
          style={{
            gridArea: area({ x: x - box.x, y: y - box.y, w: 1, h: 1 }),
            ...borders(used, x, y),
          }}
        />
      ))}
      {labelBox && (
        <span
          className={styles.caption}
          style={{ gridArea: area({ ...labelBox, x: labelBox.x - box.x, y: labelBox.y - box.y }) }}
        >
          {caption}
        </span>
      )}
    </>
  );
}

export function FloorShape({ cells, tone, caption, table }: ShapeProps): ReactNode {
  if (cells.length === 0) {
    return null;
  }
  const box = bounds(cells);
  const style = {
    gridArea: area(box),
    gridTemplateColumns: `repeat(${String(box.w)}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${String(box.h)}, minmax(0, 1fr))`,
  };
  const children = shapeContents(cells, box, caption);
  const className = cx(styles.piece, styles[tone]);
  const label =
    table && tf('floor.tableLabel', { code: table.value.code, seats: table.value.seats });
  if (table?.choose) {
    return (
      <button
        type="button"
        className={className}
        style={style}
        aria-label={label}
        title={label}
        aria-pressed={table.active}
        onClick={(event) => {
          if (event.detail === 0) {
            table.choose?.();
          }
        }}
      >
        {children}
      </button>
    );
  }
  return (
    <div className={className} style={style} title={label}>
      {children}
    </div>
  );
}
