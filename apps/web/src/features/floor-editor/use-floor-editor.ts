import type { FloorPlanView, FloorTableFormFields } from '@shopflow/contracts';
import { useState, type SubmitEvent } from 'react';

import { type MessageKey } from '@/i18n';

import type { FloorCaller } from './floor-editor-api';
import { hydrateFloor } from './hydrate-floor';
import { useFloorExit } from './use-floor-exit';
import { useFloorHistory } from './use-floor-history';
import { useFloorInteraction } from './use-floor-interaction';
import { useFloorSave } from './use-floor-save';

type Options = {
  caller: FloorCaller;
  view: FloorPlanView;
  reload: () => Promise<FloorPlanView | undefined>;
};
type Editor = {
  history: ReturnType<typeof useFloorHistory>;
  state: ReturnType<typeof useFloorInteraction>;
  write: ReturnType<typeof useFloorSave>;
  exit: ReturnType<typeof useFloorExit>;
  status: MessageKey;
  busy: boolean;
  failedReload: boolean;
  apply: (event: SubmitEvent<HTMLFormElement>) => void;
  save: () => void;
  reload: () => void;
};

function statusText(busy: boolean, editing: boolean, dirty: boolean): MessageKey {
  if (busy) {
    return 'floor.saving';
  }
  if (editing) {
    return 'floor.editing';
  }
  return dirty ? 'floor.dirty' : 'saved';
}

function useFloorReload(
  reload: Options['reload'],
  accept: (view: FloorPlanView) => void,
): {
  busy: boolean;
  failed: boolean;
  start: () => Promise<void>;
} {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  async function start(): Promise<void> {
    setState('busy');
    const view = await reload();
    if (view === undefined) {
      setState('failed');
      return;
    }
    accept(view);
    setState('idle');
  }
  return { busy: state === 'busy', failed: state === 'failed', start };
}

export function useFloorEditor({ caller, view, reload }: Options): Editor {
  const [initial] = useState(() => hydrateFloor(view));
  const history = useFloorHistory(initial);
  const state = useFloorInteraction(history);
  const { editor } = state;
  const write = useFloorSave(caller, view, {
    reload: (saved) => {
      history.reset(hydrateFloor(saved));
      state.select(state.index);
    },
    saved: history.saved,
  });
  const refresh = useFloorReload(reload, write.accept);
  const busy = write.busy || refresh.busy;
  const exit = useFloorExit(history.dirty || Boolean(editor.draft), busy);
  const submit = tableSubmit(state, busy, write.save);
  return {
    history,
    state,
    write,
    exit,
    busy,
    failedReload: refresh.failed,
    status: statusText(write.busy, Boolean(editor.draft), history.dirty),
    apply: (event) => {
      void editor.form.handleSubmit((fields) => {
        submit(fields, false);
      })(event);
    },
    save: () => {
      if (editor.draft) {
        editor.fold(false);
        void editor.form.handleSubmit((fields) => {
          submit(fields, true);
        })();
      } else {
        write.save(history.zones);
      }
    },
    reload: () => {
      exit.run(() => {
        void refresh.start();
      });
    },
  };
}

function tableSubmit(
  state: Editor['state'],
  busy: boolean,
  persist: Editor['write']['save'],
): (fields: FloorTableFormFields, save: boolean) => void {
  return (fields, save) => {
    const next = state.editor.prepare(fields);
    if (next && !busy) {
      state.commit(next.zones, next.index);
      if (save) {
        persist(next.zones);
      }
    }
  };
}
