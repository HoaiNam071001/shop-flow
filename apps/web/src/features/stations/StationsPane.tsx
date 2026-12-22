import type { KitchenSetup } from '@shopflow/contracts';
import { Alert, Dropdown, EmptyState } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import { StationTable } from './StationTable';
import { unroutedCategories } from './station-routes';
import styles from './stations.module.css';
import type { StationsScreenState } from './use-stations-screen';

type Props = { state: StationsScreenState; setup: KitchenSetup; manage: boolean };

function UnroutedAlert({ state, setup }: Omit<Props, 'manage'>): ReactNode {
  const { categories, prepTypes } = state.lookups;
  const loose = unroutedCategories(setup, categories, prepTypes);
  const fallback = setup.stations.find((station) => station.id === setup.defaultStationId);
  if (loose.length === 0 || !fallback) {
    return null;
  }
  return (
    <Alert tone="warning">
      {tf('stations.unrouted', {
        count: loose.length,
        names: loose.map(({ name }) => name).join(', '),
        station: fallback.name,
      })}
    </Alert>
  );
}

function DefaultPicker({ state, setup, manage }: Props): ReactNode {
  const active = setup.stations.filter((station) => station.isActive);
  return (
    <div className={styles.defaultRow}>
      <Dropdown
        label={t('stations.default')}
        options={active.map(({ id, name }) => ({ value: id, label: name }))}
        value={setup.defaultStationId ?? ''}
        disabled={!manage || state.busy}
        onChange={(stationId) => {
          const name = active.find(({ id }) => id === stationId)?.name ?? '';
          state.run({ kind: 'setDefault', stationId }, tf('stations.defaultSet', { name }));
        }}
      />
    </div>
  );
}

export function StationsPane(props: Props): ReactNode {
  const { setup } = props;
  return (
    <div className={styles.pane}>
      <p className={styles.note}>{t('stations.note')}</p>
      <UnroutedAlert state={props.state} setup={setup} />
      {setup.stations.length > 0 ? (
        <>
          <DefaultPicker {...props} />
          <StationTable {...props} />
        </>
      ) : (
        <EmptyState icon="kitchen" title={t('stations.empty')} />
      )}
    </div>
  );
}
