import {
  floorPlanSchema,
  type FloorPlanView,
  type SavedFloorPlan,
  type FloorPlan,
} from '@shopflow/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { t, tf } from '@/i18n';

import { floorQueryKey, putFloor, type FloorCaller } from './floor-editor-api';
import type { FloorZone } from './floor-geometry';
import { toPlan } from './floor-identities';
import { floorSaveError } from './floor-save-error';

type SaveState = {
  busy: boolean;
  error?: { message: string; stale?: boolean };
  save: (zones: FloorZone[]) => void;
  accept: (view: FloorPlanView) => void;
};

export function useFloorSave(
  caller: FloorCaller,
  view: FloorPlanView,
  actions: {
    reload: (view: FloorPlanView) => void;
    saved: (zones: FloorZone[], view: SavedFloorPlan) => void;
  },
): SaveState {
  const [version, setVersion] = useState(view.version);
  const [error, setError] = useState<SaveState['error']>();
  const locked = useRef(false);
  const query = useQueryClient();
  function accept(current: FloorPlanView): void {
    setVersion(current.version);
    setError(undefined);
    actions.reload(current);
  }
  const write = useMutation({
    mutationFn: ({ body }: { body: FloorPlan; zones: FloorZone[] }) => putFloor(caller, body),
    onSuccess: (current, { zones }) => {
      const { archivedTableIds: _archived, ...view } = current;
      query.setQueryData(floorQueryKey(caller), view);
      setVersion(view.version);
      actions.saved(zones, current);
    },
    onError: (failure) => {
      setError(floorSaveError(failure));
    },
    onSettled: () => {
      locked.current = false;
    },
  });
  function save(zones: FloorZone[]): void {
    if (locked.current) {
      return;
    }
    const parsed = floorPlanSchema.safeParse(toPlan(version, zones));
    if (!parsed.success) {
      setError({ message: invalidPlanMessage(parsed.error.issues[0]?.path, zones) });
      return;
    }
    locked.current = true;
    setError(undefined);
    write.mutate({ body: parsed.data, zones });
  }
  return { busy: write.isPending, error, save, accept };
}

function invalidPlanMessage(path: (string | number)[] | undefined, zones: FloorZone[]): string {
  const table =
    path?.[2] === 'tables' && typeof path[1] === 'number' && typeof path[3] === 'number'
      ? zones[path[1]]?.tables[path[3]]
      : undefined;
  return table ? tf('floor.problemTable', { code: table.code }) : t('floor.invalidPlan');
}
