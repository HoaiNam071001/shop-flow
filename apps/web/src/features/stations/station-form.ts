import {
  STATION_COLOR_DEFAULT,
  STATION_NAME_MAX,
  stationColorSchema,
  type Station,
  type StationInput,
} from '@shopflow/contracts';
import { z } from 'zod';

import { t } from '@/i18n';

export const stationFormSchema = z.object({
  name: z.string().trim().min(1, t('stations.nameRequired')).max(STATION_NAME_MAX),
  color: stationColorSchema,
  /** `''` is "no ticket printer". */
  printerId: z.string(),
  productTypeIds: z.array(z.string()),
  categoryIds: z.array(z.string()),
  autoPrint: z.boolean(),
  showOnScreen: z.boolean(),
});
export type StationForm = z.infer<typeof stationFormSchema>;

const NEW_STATION: StationForm = {
  name: '',
  color: STATION_COLOR_DEFAULT,
  printerId: '',
  productTypeIds: [],
  categoryIds: [],
  autoPrint: true,
  showOnScreen: true,
};

export function stationDefaults(station?: Station): StationForm {
  if (!station) {
    return NEW_STATION;
  }
  const { name, color, printerId, productTypeIds, categoryIds, autoPrint, showOnScreen } = station;
  return {
    name,
    color,
    printerId: printerId ?? '',
    productTypeIds,
    categoryIds,
    autoPrint,
    showOnScreen,
  };
}

export function stationInput(form: StationForm): StationInput {
  return { ...form, printerId: form.printerId === '' ? null : form.printerId };
}

/** A station with no rule only takes items whose product names it; the default needs none. */
export function hasNoRule(form: StationForm, isDefault: boolean): boolean {
  return !isDefault && form.productTypeIds.length + form.categoryIds.length === 0;
}
