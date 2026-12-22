import { Alert, Button, Icon, Toast, ToastRegion } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { ConfirmDialog } from './ConfirmDialog';
import { PrinterDialog } from './PrinterDialog';
import { SetupStatus } from './SetupStatus';
import { StationDialog } from './StationDialog';
import { StationsTabs } from './StationsTabs';
import type { StationsCaller } from './stations-api';
import styles from './stations.module.css';
import {
  useStationsScreen,
  type StationsScreenState,
  type StationsTab,
} from './use-stations-screen';

export type StationsScreenProps = {
  caller: StationsCaller;
  manage: boolean;
  initialTab: StationsTab;
  frame: (actions: ReactNode, content: ReactNode) => ReactNode;
};

function addButton(state: StationsScreenState): ReactNode {
  const stations = state.tab === 'stations';
  return (
    <Button
      variant="primary"
      size="lg"
      icon={<Icon name="plus" />}
      disabled={!state.setup.isSuccess || state.busy}
      onClick={() => {
        if (stations) {
          state.setStationDialog({});
        } else {
          state.setPrinterDialog({});
        }
      }}
    >
      {t(stations ? 'stations.add' : 'stations.addPrinter')}
    </Button>
  );
}

function dialogs(state: StationsScreenState, manage: boolean): ReactNode {
  const setup = state.setup.data;
  if (!setup) {
    return null;
  }
  return (
    <>
      {state.stationDialog ? (
        <StationDialog
          state={state}
          setup={setup}
          station={state.stationDialog.station}
          manage={manage}
        />
      ) : null}
      {state.printerDialog ? (
        <PrinterDialog
          state={state}
          setup={setup}
          printer={state.printerDialog.printer}
          manage={manage}
        />
      ) : null}
      {state.confirm ? <ConfirmDialog state={state} confirm={state.confirm} /> : null}
    </>
  );
}

/** A52: the stations items go to when sent to the kitchen, and the branch printers. */
export function StationsScreen({
  caller,
  manage,
  initialTab,
  frame,
}: StationsScreenProps): ReactNode {
  const state = useStationsScreen(caller, initialTab);
  const setup = state.setup.data;
  return frame(
    manage ? addButton(state) : null,
    <div className={styles.page}>
      {manage ? null : <Alert tone="warning">{t('stations.readOnly')}</Alert>}
      {setup ? (
        <StationsTabs state={state} setup={setup} manage={manage} />
      ) : (
        <SetupStatus query={state.setup} />
      )}
      {dialogs(state, manage)}
      <ToastRegion label={t('stations.notices')}>
        {state.notice ? (
          <Toast
            key={state.notice.id}
            title={state.notice.text}
            tone={state.notice.tone}
            closeLabel={t('close')}
          />
        ) : null}
      </ToastRegion>
    </div>,
  );
}
