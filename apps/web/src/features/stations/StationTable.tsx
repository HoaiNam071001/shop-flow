import type { KitchenSetup, Station } from '@shopflow/contracts';
import { Badge, Table, type TableColumn } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { StationActions } from './StationActions';
import { StationName } from './StationName';
import { routeNames } from './station-routes';
import styles from './stations.module.css';
import type { StationsScreenState } from './use-stations-screen';

type Props = { state: StationsScreenState; setup: KitchenSetup; manage: boolean };

function Routes({ station, state }: { station: Station; state: StationsScreenState }): ReactNode {
  const names = routeNames(station, state.lookups.names);
  if (names.length === 0) {
    return <span className={styles.hint}>{t('stations.ownOnly')}</span>;
  }
  return (
    <span className={styles.chips}>
      {names.map((name) => (
        <Badge key={name}>{name}</Badge>
      ))}
    </span>
  );
}

function columns({ state, setup, manage }: Props): TableColumn<Station>[] {
  const printers = new Map(setup.printers.map((printer) => [printer.id, printer.name]));
  return [
    {
      key: 'name',
      label: t('stations.col.station'),
      render: (station) => (
        <StationName station={station} isDefault={station.id === setup.defaultStationId} />
      ),
    },
    {
      key: 'routes',
      label: t('stations.col.routes'),
      render: (station) => <Routes station={station} state={state} />,
    },
    {
      key: 'printer',
      label: t('stations.col.printer'),
      render: ({ printerId }) =>
        (printerId === null ? undefined : printers.get(printerId)) ?? (
          <span className={styles.hint}>{t('stations.noPrinter')}</span>
        ),
    },
    {
      key: 'status',
      label: t('stations.col.status'),
      render: ({ isActive }) => (
        <Badge tone={isActive ? 'success' : 'neutral'}>
          {t(isActive ? 'stations.on' : 'stations.off')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: t('stations.col.actions'),
      render: (station) => (
        <StationActions
          station={station}
          index={setup.stations.indexOf(station)}
          length={setup.stations.length}
          state={state}
          manage={manage}
        />
      ),
    },
  ];
}

export function StationTable(props: Props): ReactNode {
  return (
    <Table
      columns={columns(props)}
      rows={props.setup.stations}
      label={t('stations.list')}
      emptyState={{ title: t('stations.empty') }}
      getRowProps={(row) => ({ className: row.isActive ? undefined : styles.inactive })}
    />
  );
}
