import { ERROR_CODES, KITCHEN_SETUP_CONFLICTS } from '@shopflow/contracts';
import { z } from 'zod';

import type { MessageKey } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

const conflictDetails = z.object({ reason: z.nativeEnum(KITCHEN_SETUP_CONFLICTS) });
export type SetupConflict = z.infer<typeof conflictDetails>['reason'];

/** The `details.reason` of a kitchen setup 409, or undefined for any other failure. */
export function conflictReason(error: unknown): SetupConflict | undefined {
  if (!(error instanceof ApiRequestError) || error.code !== ERROR_CODES.CONFLICT) {
    return undefined;
  }
  const parsed = conflictDetails.safeParse(error.details);
  return parsed.success ? parsed.data.reason : undefined;
}

/** What the screen says when a write fails for a reason the form did not catch. */
export function writeErrorKey(error: unknown): MessageKey {
  const reason = conflictReason(error);
  if (reason === KITCHEN_SETUP_CONFLICTS.limit) {
    return 'stations.limit';
  }
  if (reason === KITCHEN_SETUP_CONFLICTS.defaultStation) {
    return 'stations.defaultLocked';
  }
  if (reason === KITCHEN_SETUP_CONFLICTS.orderMismatch) {
    return 'stations.stale';
  }
  return 'stations.writeError';
}
