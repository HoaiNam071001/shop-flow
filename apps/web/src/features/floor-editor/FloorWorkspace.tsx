import type { ReactNode, SubmitEventHandler } from 'react';

import { t } from '@/i18n';

import { FloorBoard } from './FloorBoard';
import { TableForm } from './TableForm';
import { ToolModes } from './ToolModes';
import { ZoneControls } from './ZoneControls';
import { ZoneDialog } from './ZoneDialog';
import { ZoneTabs } from './ZoneTabs';
import styles from './floor-editor.module.css';
import type { FloorHistory } from './use-floor-history';
import type { useFloorInteraction } from './use-floor-interaction';

type Props = {
  state: ReturnType<typeof useFloorInteraction>;
  history: FloorHistory;
  manage: boolean;
  busy: boolean;
  apply: SubmitEventHandler<HTMLFormElement>;
};

function canvas({ state, history, manage, busy, apply }: Props): ReactNode {
  const { zone, index, mode, editor } = state;
  if (!zone) {
    return <p>{t(manage ? 'floor.empty' : 'floor.emptyReadOnly')}</p>;
  }
  return (
    <div className={styles.workspace}>
      <FloorBoard
        key={index}
        zone={zone}
        mode={mode}
        draft={editor.draft}
        enabled={manage && !busy}
        choose={state.chooseTable}
        clear={editor.clear}
        finish={state.finish}
        report={state.report}
      />
      {manage && (
        <TableForm
          editor={editor}
          zones={history.zones}
          onSubmit={apply}
          onExtend={state.extend}
          onCancel={editor.clear}
          onRemove={state.remove}
          disabled={busy}
        />
      )}
    </div>
  );
}

function tools({ state, history, busy }: Props): ReactNode {
  const { zone, mode, editor } = state;
  return (
    <>
      <ZoneControls
        zone={zone}
        history={history}
        open={state.setDialog}
        step={state.step}
        disabled={busy}
      />
      {zone && (
        <ToolModes
          value={mode}
          choose={state.chooseMode}
          disabled={busy}
          resume={editor.draft?.folded ? state.resume : undefined}
        />
      )}
    </>
  );
}

export function FloorWorkspace(props: Props): ReactNode {
  const { state, history, manage, busy } = props;
  const { index, dialog, feedback } = state;
  return (
    <>
      {history.zones.length > 0 && (
        <ZoneTabs zones={history.zones} index={index} select={state.select} disabled={busy} />
      )}
      {manage && tools(props)}
      {feedback && (
        <div role="alert" className={styles.error}>
          {t(feedback)}
        </div>
      )}
      {canvas(props)}
      {manage && dialog && (
        <ZoneDialog
          action={dialog}
          zones={history.zones}
          index={index}
          commit={state.commit}
          close={state.closeDialog}
        />
      )}
    </>
  );
}
