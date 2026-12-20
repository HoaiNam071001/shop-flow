import { PAGE_SIZE_DEFAULT } from '@shopflow/contracts';
import { Button, Modal } from '@shopflow/ui';
import { useIsFetching } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { t } from '@/i18n';

import { PriceLoadState } from './PriceLoadState';
import { PriceSimulationForm, SIMULATION_FORM_ID } from './PriceSimulationForm';
import type { PriceBookAccess } from './price-book-access';
import { PRICE_BOOKS, usePriceVariants } from './price-queries';

export function PriceSimulationDialog({
  access,
  close,
}: {
  access: PriceBookAccess;
  close: () => void;
}): ReactNode {
  const query = usePriceVariants(access, { limit: PAGE_SIZE_DEFAULT });
  const busy = useIsFetching({ queryKey: [PRICE_BOOKS, access.userId, 'simulation'] }) > 0;
  return (
    <Modal
      open
      size="lg"
      title={t('prices.simulate')}
      description={t('prices.simHelp')}
      closeLabel={t('close')}
      onClose={close}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={close}>
            {t('close')}
          </Button>
          <Button
            size="sm"
            variant="primary"
            type="submit"
            form={SIMULATION_FORM_ID}
            disabled={busy || !query.data}
          >
            {t('prices.calculate')}
          </Button>
        </>
      }
    >
      {query.data ? (
        <PriceSimulationForm access={access} initial={query.data.pages[0]?.items[0]} />
      ) : (
        <PriceLoadState
          loading={query.isPending}
          error={query.isError ? 'prices.pickError' : undefined}
          retry={() => {
            void query.refetch();
          }}
        />
      )}
    </Modal>
  );
}
