import type { FloorPlanView } from '@shopflow/contracts';
import { Alert, Button } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { FloorLeaveDialog } from './FloorLeaveDialog';
import { FloorToolbar } from './FloorToolbar';
import { FloorWorkspace } from './FloorWorkspace';
import type { FloorCaller } from './floor-editor-api';
import type { FloorFrame, FloorNavigation } from './floor-editor-frame';
import styles from './floor-editor.module.css';
import { useFloorEditor } from './use-floor-editor';

type Props = {
  caller: FloorCaller;
  view: FloorPlanView;
  reload: () => Promise<FloorPlanView | undefined>;
  frame: FloorFrame;
  navigation: FloorNavigation;
  manage: boolean;
};

export function FloorEditorSession({ frame, navigation, manage, ...options }: Props): ReactNode {
  const editor = useFloorEditor(options);
  const { exit, write, busy, status, history, state } = editor;
  return frame(
    <FloorToolbar
      status={status}
      disabled={busy}
      canPrint={manage}
      save={manage ? editor.save : undefined}
    />,
    <div className={styles.page}>
      {!manage && <Alert tone="warning">{t('floor.readOnly')}</Alert>}
      {write.error && (
        <Alert tone="danger">
          {write.error.message}
          {write.error.stale && (
            <Button size="sm" variant="secondary" onClick={editor.reload} disabled={busy}>
              {t('floor.reload')}
            </Button>
          )}
        </Alert>
      )}
      {editor.failedReload && <Alert tone="danger">{t('floor.loadError')}</Alert>}
      <FloorWorkspace {...{ state, history, manage, busy }} apply={editor.apply} />
      {exit.pending && <FloorLeaveDialog stay={exit.stay} discard={exit.discard} />}
    </div>,
    {
      changeBranch: (id) => {
        if (id !== options.caller.branchId) {
          exit.run(() => {
            navigation.changeBranch(id);
          });
        }
      },
      signOut: () => {
        exit.run(navigation.signOut);
      },
    },
  );
}
