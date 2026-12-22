import {
  ACCOUNT_NAME_MIN,
  ACCOUNT_NUMBER_MAX,
  ACCOUNT_NUMBER_MIN,
  bankAccountInputSchema,
  VIETQR_BANKS,
  type BankAccount,
  type BankAccountInput,
} from '@shopflow/contracts';
import { z } from 'zod';

import { tf } from '@/i18n';

const shape = bankAccountInputSchema.shape;

/** The account form: the contract's rules with the screen's messages. */
export const accountFormSchema = z.object({
  bankCode: shape.bankCode,
  accountNumber: z.string().superRefine((value, ctx) => {
    if (!shape.accountNumber.safeParse(value).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: tf('payments.account.numberInvalid', {
          min: ACCOUNT_NUMBER_MIN,
          max: ACCOUNT_NUMBER_MAX,
        }),
      });
    }
  }),
  accountName: z.string().superRefine((value, ctx) => {
    if (!shape.accountName.safeParse(value).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: tf('payments.account.ownerInvalid', { min: ACCOUNT_NAME_MIN }),
      });
    }
  }),
});
export type AccountForm = z.infer<typeof accountFormSchema>;

export function accountDefaults(account?: BankAccount): AccountForm {
  return {
    bankCode: account?.bankCode ?? VIETQR_BANKS[0].code,
    accountNumber: account?.accountNumber ?? '',
    accountName: account?.accountName ?? '',
  };
}

export function accountInput(form: AccountForm): BankAccountInput {
  return bankAccountInputSchema.parse(form);
}
