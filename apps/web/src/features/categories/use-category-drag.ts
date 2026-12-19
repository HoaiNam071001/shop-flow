import { useRef, useState, type DragEvent, type HTMLAttributes } from 'react';

import styles from './categories.module.css';
import type { CategoryMove, DropZone } from './category-tree';

const OUTER_QUARTER = 0.25;
const DRAG_FORMAT = 'text/plain';

function dropZone(event: DragEvent<HTMLTableRowElement>): DropZone {
  const { top, height } = event.currentTarget.getBoundingClientRect();
  const fraction = (event.clientY - top) / height;
  if (fraction < OUTER_QUARTER) {
    return 'before';
  }
  return fraction > 1 - OUTER_QUARTER ? 'after' : 'into';
}

type DropTarget = { id: string; zone: DropZone };
type RowProps = HTMLAttributes<HTMLTableRowElement>;
type MoveHandler = (move: CategoryMove) => void;

function staysInRow(event: DragEvent<HTMLTableRowElement>): boolean {
  const next = event.relatedTarget;
  return next instanceof Node && event.currentTarget.contains(next);
}

export function useCategoryDrag(enabled: boolean, onMove: MoveHandler): (id: string) => RowProps {
  const source = useRef<string>(undefined);
  const [dragged, setDragged] = useState<string>();
  const [target, setTarget] = useState<DropTarget>();

  function clear(): void {
    source.current = undefined;
    setDragged(undefined);
    setTarget(undefined);
  }

  return (id) => ({
    draggable: enabled,
    className: enabled ? dragClass(id, dragged, target) : undefined,
    onDragStart: (event) => {
      if (!enabled) {
        event.preventDefault();
        return;
      }
      source.current = id;
      const { dataTransfer } = event;
      dataTransfer.effectAllowed = 'move';
      dataTransfer.setData(DRAG_FORMAT, id);
      setDragged(id);
    },
    onDragOver: (event) => {
      if (!enabled || source.current === undefined) {
        return;
      }
      event.preventDefault();
      const { dataTransfer } = event;
      dataTransfer.dropEffect = 'move';
      setTarget(source.current === id ? undefined : { id, zone: dropZone(event) });
    },
    onDragLeave: (event) => {
      if (!staysInRow(event)) {
        setTarget((current) => (current?.id === id ? undefined : current));
      }
    },
    onDrop: (event) => {
      const moving = source.current;
      if (enabled && moving !== undefined) {
        event.preventDefault();
        onMove({ id: moving, targetId: id, zone: dropZone(event) });
      }
      clear();
    },
    onDragEnd: clear,
  });
}

function dragClass(id: string, dragged?: string, target?: DropTarget): string | undefined {
  if (id === dragged) {
    return styles.dragging;
  }
  if (id === target?.id) {
    return styles[target.zone];
  }
  return undefined;
}
