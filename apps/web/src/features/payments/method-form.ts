import {
  paymentMethodInputSchema,
  TRANSFER_PREFIX_MAX,
  type BankAccount,
  type PaymentMethod,
  type PaymentMethodInput,
} from '@shopflow/contracts';
import { z } from 'zod';

import { tf } from '@/i18n';

const prefixShape = paymentMethodInputSchema.shape.transferPrefix;

export const methodFormSchema = z.object({
  /** '' while no account is chosen. */
  bankAccountId: z.string(),
  transferPrefix: z.string().superRefine((value, ctx) => {
    if (!prefixShape.safeParse(value).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: tf('payments.method.prefixInvalid', { max: TRANSFER_PREFIX_MAX }),
      });
    }
  }),
  allowManualConfirm: z.boolean(),
  requireReference: z.boolean(),
});
export type MethodForm = z.infer<typeof methodFormSchema>;

/** A bank method without an account starts on the first one, as most shops have only one. */
export function methodDefaults(method: PaymentMethod, accounts: BankAccount[]): MethodForm {
  return {
    bankAccountId: method.bankAccountId ?? accounts[0]?.id ?? '',
    transferPrefix: method.transferPrefix,
    allowManualConfirm: method.allowManualConfirm,
    requireReference: method.requireReference,
  };
}

export function methodInput(form: MethodForm, bank: boolean): PaymentMethodInput {
  return paymentMethodInputSchema.parse({
    ...form,
    bankAccountId: bank && form.bankAccountId !== '' ? form.bankAccountId : null,
    transferPrefix: bank ? form.transferPrefix : '',
  });
}
