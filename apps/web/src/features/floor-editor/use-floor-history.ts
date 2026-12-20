import type { SavedFloorPlan } from '@shopflow/contracts';
import { useState } from 'react';

import { type FloorZone } from './floor-geometry';
import { floorIdentities, reconcileFloor } from './floor-identities';

type State = { entries: FloorZone[][]; cursor: number; saved: string; archived: string[] };
export type FloorHistory = {
  zones: FloorZone[];
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  commit: (zones: FloorZone[]) => void;
  undo: () => void;
  redo: () => void;
  saved: (zones: FloorZone[], view: SavedFloorPlan) => void;
  reset: (zones: FloorZone[]) => void;
};

function initial(zones: FloorZone[]): State {
  return { entries: [zones], cursor: 0, saved: JSON.stringify(zones), archived: [] };
}

function savedState(state: State, zones: FloorZone[], view: SavedFloorPlan): State {
  const active = new Set(view.zones.flatMap((zone) => zone.tables.map((table) => table.id)));
  const archived = [...new Set([...state.archived, ...view.archivedTableIds])].filter(
    (id) => !active.has(id),
  );
  const ids = floorIdentities(zones, { ...view, archivedTableIds: archived });
  const entries = state.entries.map((entry) => reconcileFloor(entry, ids));
  return { ...state, entries, archived, saved: JSON.stringify(entries[state.cursor]) };
}

export function useFloorHistory(zones: FloorZone[]): FloorHistory {
  const [history, setHistory] = useState(() => initial(zones));
  const current = history.entries[history.cursor] ?? zones;
  return {
    zones: current,
    dirty: JSON.stringify(current) !== history.saved,
    canUndo: history.cursor > 0,
    canRedo: history.cursor + 1 < history.entries.length,
    commit: (next) => {
      setHistory((state) => {
        if (JSON.stringify(next) === JSON.stringify(state.entries[state.cursor])) {
          return state;
        }
        return {
          ...state,
          entries: [...state.entries.slice(0, state.cursor + 1), next],
          cursor: state.cursor + 1,
        };
      });
    },
    undo: () => {
      setHistory((state) => ({ ...state, cursor: Math.max(0, state.cursor - 1) }));
    },
    redo: () => {
      setHistory((state) => ({
        ...state,
        cursor: Math.min(state.entries.length - 1, state.cursor + 1),
      }));
    },
    saved: (next, view) => {
      setHistory((state) => savedState(state, next, view));
    },
    reset: (next) => {
      setHistory(initial(next));
    },
  };
}
