import type { KitchenSetup } from '@shopflow/contracts';
import { Tabs } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { PrintersPane } from './PrintersPane';
import { StationsPane } from './StationsPane';
import type { StationsScreenState } from './use-stations-screen';

type Props = { state: StationsScreenState; setup: KitchenSetup; manage: boolean };

export function StationsTabs({ state, setup, manage }: Props): ReactNode {
  return (
    <Tabs
      label={t('stations.tabs')}
      value={state.tab}
      onChange={(tab) => {
        state.setTab(tab === 'printers' ? 'printers' : 'stations');
      }}
      items={[
        {
          id: 'stations',
          label: t('stations.tab.stations'),
          count: setup.stations.length,
          content: <StationsPane state={state} setup={setup} manage={manage} />,
        },
        {
          id: 'printers',
          label: t('stations.tab.printers'),
          count: setup.printers.length,
          content: <PrintersPane state={state} setup={setup} manage={manage} />,
        },
      ]}
    />
  );
}
