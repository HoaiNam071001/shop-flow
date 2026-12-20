import { Button, Icon } from '@shopflow/ui';
import type { ReactNode } from 'react';

import { ROUTES } from '@/app/routes';
import { t, tf } from '@/i18n';

import { PriceBookListResults } from './PriceBookListResults';
import { PriceConfirm } from './PriceConfirm';
import { PriceFilters } from './PriceFilters';
import { PriceLoadState } from './PriceLoadState';
import { PriceNotices } from './PriceNotices';
import { PriceSimulationDialog } from './PriceSimulationDialog';
import type { PriceBookAccess, PriceBookFrame } from './price-book-access';
import styles from './price-books.module.css';
import { usePriceList } from './use-price-list';

function toggleConfirmation(state: ReturnType<typeof usePriceList>): ReactNode {
  const { toggling } = state;
  if (!toggling) {
    return null;
  }
  return (
    <PriceConfirm
      title={t(toggling.isActive ? 'prices.turnOffTitle' : 'prices.turnOnTitle')}
      action={t(toggling.isActive ? 'prices.turnOff' : 'prices.turnOn')}
      description={tf(toggling.isActive ? 'prices.turnOffText' : 'prices.turnOnText', {
        name: toggling.name,
      })}
      close={() => {
        state.selectToggle();
      }}
      confirm={state.toggle}
      pending={state.pending}
    />
  );
}

export function PriceBookList({
  access,
  frame,
}: {
  access: PriceBookAccess;
  frame: PriceBookFrame;
}): ReactNode {
  const state = usePriceList(access);
  return frame(
    <div className={styles.actions}>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          state.setSimulation(true);
        }}
      >
        {t('prices.simulate')}
      </Button>
      {access.manage && (
        <Button
          size="sm"
          variant="primary"
          icon={<Icon name="plus" />}
          onClick={() => {
            window.location.hash = ROUTES.createPriceBook;
          }}
        >
          {t('prices.add')}
        </Button>
      )}
    </div>,
    <div className={styles.page}>
      <PriceFilters access={access} filter={state.filter} />
      <PriceBookListResults access={access} state={state} />
      {state.error && <PriceLoadState error="prices.saveError" />}
      {toggleConfirmation(state)}
      {state.simulation && (
        <PriceSimulationDialog
          access={access}
          close={() => {
            state.setSimulation(false);
          }}
        />
      )}
      <PriceNotices notice={state.notice} />
    </div>,
  );
}
