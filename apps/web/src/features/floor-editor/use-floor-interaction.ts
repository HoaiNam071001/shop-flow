import { useState } from 'react';

import type { MessageKey } from '@/i18n';

import { eraseCells, movePiece, updateZone } from './floor-changes';
import type { FloorTable, FloorZone } from './floor-geometry';
import type { FloorMode } from './floor-modes';
import type { FloorHistory } from './use-floor-history';
import type { PointerResult } from './use-floor-pointer';
import { useFloorTable, type TableEditor } from './use-floor-table';
import type { ZoneAction } from './zone-settings';

type Interaction = {
  zone?: FloorZone;
  index: number;
  mode: FloorMode;
  editor: TableEditor;
  feedback?: MessageKey;
  dialog?: ZoneAction;
  setDialog: (action?: ZoneAction) => void;
  commit: (next: FloorZone[], index: number) => void;
  select: (index: number) => void;
  step: (direction: 'undo' | 'redo') => void;
  chooseMode: (mode: FloorMode) => void;
  chooseTable: (table: FloorTable) => void;
  finish: (result: PointerResult) => void;
  report: (error?: MessageKey) => void;
  remove: () => void;
  extend: () => void;
  resume: () => void;
  closeDialog: () => void;
};

function finishDrag(
  result: PointerResult,
  mode: FloorMode,
  zone: FloorZone,
  { editor, apply }: { editor: TableEditor; apply: (next: FloorZone) => void },
): void {
  const { moving, cells, click, base } = result;
  if (moving) {
    if (!click) {
      apply(movePiece(zone, moving, cells));
    } else if ('code' in moving) {
      editor.open(moving.cells, moving);
    }
    return;
  }
  if (mode === 'erase') {
    apply(eraseCells(zone, cells));
  } else if (mode === 'wall' || mode === 'door' || mode === 'bar') {
    apply({ ...zone, decor: [...zone.decor, { kind: mode, cells }] });
  } else if (base) {
    editor.extend(cells);
  } else {
    editor.open(cells);
  }
}

export function useFloorInteraction(history: FloorHistory): Interaction {
  const { zones } = history;
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<FloorMode>('select');
  const [dialog, setDialog] = useState<ZoneAction>();
  const [feedback, report] = useState<MessageKey>();
  const index = Math.max(0, Math.min(active, zones.length - 1));
  const zone = zones[index];
  const editor = useFloorTable({ zone, index, zones });
  function select(target: number): void {
    editor.clear();
    report(undefined);
    setActive(target);
  }
  function commit(next: FloorZone[], target: number): void {
    history.commit(next);
    select(target);
  }
  function apply(next: FloorZone): void {
    commit(updateZone(zones, index, next), index);
  }
  const chooseMode = modeAction(editor, setMode, report);
  return {
    zone,
    index,
    mode,
    editor,
    feedback,
    dialog,
    setDialog,
    commit,
    select,
    report,
    step: (direction) => {
      history[direction]();
      select(index);
    },
    chooseMode,
    extend: () => {
      chooseMode('draw');
    },
    resume: () => {
      editor.fold(false);
    },
    closeDialog: () => {
      setDialog(undefined);
    },
    ...tableActions({ zone, editor, report, apply, mode }),
  };
}

function tableActions({
  zone,
  editor,
  report,
  apply,
  mode,
}: {
  zone?: FloorZone;
  editor: TableEditor;
  report: Interaction['report'];
  apply: (zone: FloorZone) => void;
  mode: FloorMode;
}): Pick<Interaction, 'chooseTable' | 'finish' | 'remove'> {
  return {
    chooseTable: (table) => {
      report(undefined);
      editor.open(table.cells, table);
    },
    finish: (result) => {
      if (zone) {
        finishDrag(result, mode, zone, { editor, apply });
      }
    },
    remove: () => {
      if (zone && editor.draft?.table) {
        apply({ ...zone, tables: zone.tables.filter((table) => table !== editor.draft?.table) });
      }
    },
  };
}

function modeAction(
  editor: TableEditor,
  setMode: (mode: FloorMode) => void,
  report: Interaction['report'],
): Interaction['chooseMode'] {
  return (next) => {
    setMode(next);
    report(undefined);
    if (next === 'draw' && editor.draft) {
      editor.fold(true);
    } else {
      editor.clear();
    }
  };
}
