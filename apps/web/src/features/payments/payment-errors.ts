import { ERROR_CODES, PAYMENT_SETUP_CONFLICTS } from '@shopflow/contracts';
import { z } from 'zod';

import type { MessageKey } from '@/i18n';
import { ApiRequestError } from '@/lib/api-client';

const conflictDetails = z.object({ reason: z.nativeEnum(PAYMENT_SETUP_CONFLICTS) });
export type PaymentConflict = z.infer<typeof conflictDetails>['reason'];

/** The `details.reason` of a payment setup 409, or undefined for any other failure. */
export function conflictReason(error: unknown): PaymentConflict | undefined {
  if (!(error instanceof ApiRequestError) || error.code !== ERROR_CODES.CONFLICT) {
    return undefined;
  }
  const parsed = conflictDetails.safeParse(error.details);
  return parsed.success ? parsed.data.reason : undefined;
}

const MESSAGES: Partial<Record<PaymentConflict, MessageKey>> = {
  [PAYMENT_SETUP_CONFLICTS.noAccount]: 'payments.needAccount',
  [PAYMENT_SETUP_CONFLICTS.accountInUse]: 'payments.accounts.inUse',
  [PAYMENT_SETUP_CONFLICTS.accountTaken]: 'payments.account.taken',
  [PAYMENT_SETUP_CONFLICTS.limit]: 'payments.accounts.limit',
};

/** What the screen says when a write fails for a reason the form did not catch. */
export function writeErrorKey(error: unknown): MessageKey {
  const reason = conflictReason(error);
  return (reason === undefined ? undefined : MESSAGES[reason]) ?? 'payments.writeError';
}
