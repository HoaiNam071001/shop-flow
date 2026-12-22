import type { KitchenSetup, Printer, Station } from '@shopflow/contracts';

import { t, tf } from '@/i18n';
import type { Say } from '@/lib/use-notice';

import type { SetupWrite } from './stations-api';

export type Confirm =
  { kind: 'stop'; station: Station } | { kind: 'deletePrinter'; printer: Printer };

type Context = {
  setup?: KitchenSetup;
  run: (write: SetupWrite, success: string) => void;
  say: Say;
  ask: (confirm: Confirm) => void;
};

export type StationActions = {
  toggle: (station: Station) => void;
  move: (index: number, offset: -1 | 1) => void;
  removePrinter: (printer: Printer) => void;
  confirmed: (confirm: Confirm) => void;
};

/** Row actions of A52. Stopping a station and deleting a printer ask first. */
export function stationActions({ setup, run, say, ask }: Context): StationActions {
  return {
    toggle: (station) => {
      if (station.isActive && station.id === setup?.defaultStationId) {
        say(t('stations.defaultLocked'), 'danger');
      } else if (station.isActive) {
        ask({ kind: 'stop', station });
      } else {
        const name = station.name;
        run(
          { kind: 'setActive', id: station.id, isActive: true },
          tf('stations.resumed', { name }),
        );
      }
    },
    move: (index, offset) => {
      const ids = (setup?.stations ?? []).map(({ id }) => id);
      const [moved] = ids.splice(index, 1);
      if (moved !== undefined) {
        ids.splice(index + offset, 0, moved);
        run({ kind: 'arrange', ids }, t('stations.arranged'));
      }
    },
    removePrinter: (printer) => {
      const users = (setup?.stations ?? []).filter((s) => s.printerId === printer.id);
      if (users.length > 0) {
        say(tf('printers.inUse', { names: users.map(({ name }) => name).join(', ') }), 'danger');
      } else {
        ask({ kind: 'deletePrinter', printer });
      }
    },
    confirmed: (confirm) => {
      if (confirm.kind === 'stop') {
        const { id, name } = confirm.station;
        run({ kind: 'setActive', id, isActive: false }, tf('stations.stopped', { name }));
      } else {
        const { id, name } = confirm.printer;
        run({ kind: 'deletePrinter', id }, tf('printers.deleted', { name }));
      }
    },
  };
}
