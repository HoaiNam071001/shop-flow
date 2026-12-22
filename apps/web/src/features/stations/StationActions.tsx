import type { Station } from '@shopflow/contracts';
import { Button, IconButton } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t, tf } from '@/i18n';

import styles from './stations.module.css';
import type { StationsScreenState } from './use-stations-screen';

type Props = {
  station: Station;
  index: number;
  length: number;
  state: StationsScreenState;
  manage: boolean;
};

const DIRECTIONS = [
  { offset: -1, icon: 'arrow-up', label: 'stations.up' },
  { offset: 1, icon: 'arrow-down', label: 'stations.down' },
] as const;

export function StationActions({ station, index, length, state, manage }: Props): ReactNode {
  const edit = (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => {
        state.setStationDialog({ station });
      }}
    >
      {t(manage ? 'stations.edit' : 'stations.view')}
    </Button>
  );
  if (!manage) {
    return edit;
  }
  return (
    <span className={styles.actions}>
      {edit}
      {DIRECTIONS.map(({ offset, icon, label }) => {
        const target = index + offset;
        const disabled = state.busy || target < 0 || target >= length;
        return (
          <IconButton
            key={offset}
            icon={icon}
            size="sm"
            label={tf(label, { name: station.name })}
            disabled={disabled}
            onClick={() => {
              state.move(index, offset);
            }}
          />
        );
      })}
      <Button
        size="sm"
        variant="secondary"
        disabled={state.busy}
        onClick={() => {
          state.toggle(station);
        }}
      >
        {t(station.isActive ? 'stations.stop' : 'stations.resume')}
      </Button>
    </span>
  );
}
