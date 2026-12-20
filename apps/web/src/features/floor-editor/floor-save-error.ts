import { ERROR_CODES, FLOOR_PLAN_CONFLICTS } from '@shopflow/contracts';
import { z } from 'zod';

import { t, tf } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

const conflictDetails = z.discriminatedUnion('reason', [
  z.object({ reason: z.literal(FLOOR_PLAN_CONFLICTS.stale) }),
  z.object({ reason: z.literal(FLOOR_PLAN_CONFLICTS.codeTaken) }),
  z.object({ reason: z.literal(FLOOR_PLAN_CONFLICTS.openOrder), codes: z.array(z.string()) }),
]);

export function floorSaveError(error: Error): { message: string; stale?: boolean } {
  if (!(error instanceof ApiRequestError)) {
    return { message: t('floor.saveError') };
  }
  const details = conflictDetails.safeParse(error.details);
  if (error.code === ERROR_CODES.CONFLICT && details.success) {
    switch (details.data.reason) {
      case FLOOR_PLAN_CONFLICTS.stale:
        return { message: t('floor.stale'), stale: true };
      case FLOOR_PLAN_CONFLICTS.codeTaken:
        return { message: t('floor.duplicateCode') };
      case FLOOR_PLAN_CONFLICTS.openOrder:
        return { message: tf('floor.openOrders', { codes: details.data.codes.join(', ') }) };
    }
  }
  return { message: error.serverMessage ?? t('floor.saveError') };
}
