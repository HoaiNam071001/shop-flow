import type { Printer, Station } from '@shopflow/contracts';
import { useState } from 'react';

import { useNotice, type Notice, type Say } from '@/lib/use-notice';

import { stationActions, type Confirm, type StationActions } from './station-actions';
import type { SetupWrite, StationsCaller } from './stations-api';
import { useLookups, type Lookups } from './use-lookups';
import { useSetup, useSetupRunner } from './use-setup';

export type StationsTab = 'stations' | 'printers';
export type { Confirm };

export type StationsScreenState = StationActions & {
  caller: StationsCaller;
  setup: ReturnType<typeof useSetup>;
  lookups: Lookups;
  busy: boolean;
  tab: StationsTab;
  setTab: (tab: StationsTab) => void;
  stationDialog?: { station?: Station };
  setStationDialog: (dialog?: { station?: Station }) => void;
  printerDialog?: { printer?: Printer };
  setPrinterDialog: (dialog?: { printer?: Printer }) => void;
  confirm?: Confirm;
  setConfirm: (confirm?: Confirm) => void;
  notice?: Notice;
  say: Say;
  run: (write: SetupWrite, success: string) => void;
};

export function useStationsScreen(
  caller: StationsCaller,
  initialTab: StationsTab,
): StationsScreenState {
  const setup = useSetup(caller);
  const lookups = useLookups(caller);
  const [tab, setTab] = useState<StationsTab>(initialTab);
  const [stationDialog, setStationDialog] = useState<{ station?: Station }>();
  const [printerDialog, setPrinterDialog] = useState<{ printer?: Printer }>();
  const [confirm, setConfirm] = useState<Confirm>();
  const { notice, say } = useNotice();
  const { run, busy } = useSetupRunner(caller, {
    say,
    settled: () => {
      setConfirm(undefined);
    },
  });
  return {
    ...stationActions({ setup: setup.data, run, say, ask: setConfirm }),
    caller,
    setup,
    lookups,
    busy,
    tab,
    setTab,
    stationDialog,
    setStationDialog,
    printerDialog,
    setPrinterDialog,
    confirm,
    setConfirm,
    notice,
    say,
    run,
  };
}
