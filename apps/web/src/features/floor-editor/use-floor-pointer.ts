import { type FloorCell } from '@shopflow/contracts';
import { useRef, useState, type PointerEvent, type PointerEventHandler } from 'react';

import { type FloorPiece } from './floor-changes';
import {
  cellKey,
  conflict,
  dragRect,
  unionCells,
  type Collision,
  type FloorTable,
  type FloorZone,
} from './floor-geometry';
import type { FloorMode } from './floor-modes';

export type TableDraft = { table?: FloorTable; cells: FloorCell[]; folded: boolean };
type Gesture = { id: number; start: FloorCell; moving?: FloorPiece; base?: TableDraft };
export type FloorPreview = { cells: FloorCell[]; error?: Collision };
export type PointerResult = FloorPreview & Pick<Gesture, 'moving' | 'base'> & { click: boolean };
type Props = {
  zone: FloorZone;
  mode: FloorMode;
  draft?: TableDraft;
  enabled: boolean;
  finish: (result: PointerResult) => void;
  clear: () => void;
  report: (error?: Collision) => void;
};
type PointerState = {
  preview?: FloorPreview;
  handlers: {
    onPointerDown: PointerEventHandler<HTMLDivElement>;
    onPointerMove: PointerEventHandler<HTMLDivElement>;
    onPointerUp: PointerEventHandler<HTMLDivElement>;
    onPointerCancel: PointerEventHandler<HTMLDivElement>;
    onLostPointerCapture: PointerEventHandler<HTMLDivElement>;
  };
};

function point(event: PointerEvent<HTMLDivElement>, { width, height }: FloorZone): FloorCell {
  const box = event.currentTarget.getBoundingClientRect();
  return [
    Math.max(-1, Math.min(width, Math.floor(((event.clientX - box.left) * width) / box.width))),
    Math.max(-1, Math.min(height, Math.floor(((event.clientY - box.top) * height) / box.height))),
  ];
}

function candidate(
  gesture: Gesture,
  end: FloorCell,
  zone: FloorZone,
  mode: FloorMode,
): PointerResult {
  const { start, moving, base } = gesture;
  const cells = moving
    ? moving.cells.map(([x, y]): FloorCell => [x + end[0] - start[0], y + end[1] - start[1]])
    : unionCells([...(base?.cells ?? []), ...dragRect(start, end)]);
  return {
    cells,
    moving,
    base,
    click: cellKey(start) === cellKey(end),
    error: mode === 'erase' ? undefined : conflict(zone, cells, moving ?? base?.table),
  };
}

function startGesture(
  event: PointerEvent<HTMLDivElement>,
  { zone, mode, draft }: Props,
): Gesture | undefined {
  const start = point(event, zone);
  const base =
    mode === 'draw' || (mode === 'select' && event.shiftKey && draft?.table) ? draft : undefined;
  if (mode !== 'select' || base) {
    return { id: event.pointerId, start, base };
  }
  const moving = [...zone.tables, ...zone.decor].find((item) =>
    item.cells.some((cell) => cellKey(cell) === cellKey(start)),
  );
  return moving ? { id: event.pointerId, start, moving } : undefined;
}

function capture(event: PointerEvent<HTMLDivElement>): void {
  if (typeof event.currentTarget.setPointerCapture === 'function') {
    event.currentTarget.setPointerCapture(event.pointerId);
  }
}

export function useFloorPointer(props: Props): PointerState {
  const gesture = useRef<Gesture | undefined>(undefined);
  const [preview, setPreview] = useState<FloorPreview>();
  const { zone, mode, enabled, finish, clear, report } = props;
  function update(event: PointerEvent<HTMLDivElement>, commit = false): void {
    const active = gesture.current;
    if (active?.id === event.pointerId) {
      const result = candidate(active, point(event, zone), zone, mode);
      report(result.error);
      setPreview(commit ? undefined : result);
      gesture.current = commit ? undefined : active;
      if (commit && enabled && !result.error) {
        finish(result);
      }
    }
  }
  function begin(event: PointerEvent<HTMLDivElement>): void {
    if (!enabled || mode === 'pan' || event.button !== 0 || gesture.current) {
      return;
    }
    gesture.current = startGesture(event, props);
    if (!gesture.current) {
      clear();
      return;
    }
    capture(event);
    update(event);
  }
  function cancel(event: PointerEvent<HTMLDivElement>): void {
    if (gesture.current?.id === event.pointerId) {
      gesture.current = undefined;
      setPreview(undefined);
      report();
    }
  }

  return {
    preview,
    handlers: {
      onPointerDown: begin,
      onPointerMove: update,
      onPointerUp: (event) => {
        update(event, true);
      },
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
    },
  };
}
