import type { KitchenSetup } from '@shopflow/contracts';
import { Alert } from '@shopflow/ui';
import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { ROUTES } from '@/app/routes';
import { t } from '@/i18n';

import { RoutePicker } from './RoutePicker';
import type { StationForm } from './station-form';
import type { StationsScreenState } from './use-stations-screen';

type Props = {
  state: StationsScreenState;
  form: UseFormReturn<StationForm>;
  context: { setup: KitchenSetup; editingId?: string; disabled: boolean; changed: () => void };
};

/** The product types and categories the station takes. */
export function StationRoutes({ state, form, context }: Props): ReactNode {
  const { prepTypes, categories, error } = state.lookups;
  return (
    <>
      {error ? <Alert tone="danger">{t('stations.lookupError')}</Alert> : null}
      <RoutePicker
        control={form.control}
        name="productTypeIds"
        label={t('stations.types')}
        hint={t('stations.typesHint')}
        empty={t('stations.noTypes')}
        items={prepTypes}
        link={{ href: ROUTES.productTypes, label: t('stations.manageTypes') }}
        context={context}
      />
      <RoutePicker
        control={form.control}
        name="categoryIds"
        label={t('stations.categories')}
        empty={t('stations.noCategories')}
        items={categories}
        link={{ href: ROUTES.categories, label: t('stations.manageCategories') }}
        context={context}
      />
    </>
  );
}
