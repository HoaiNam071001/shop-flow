import {
  BANK_METHODS,
  findBank,
  isMethodIn,
  type BankAccount,
  type PaymentMethodKind,
  type PaymentSetup,
} from '@shopflow/contracts';

import { t, type MessageKey } from '@/i18n';

const VISIBLE_DIGITS = 4;
const MASK = '•';

/** The account number with all but the last four digits hidden, as in the lists. */
export function maskedNumber(number: string): string {
  return `${MASK.repeat(Math.max(number.length - VISIBLE_DIGITS, 0))}${number.slice(-VISIBLE_DIGITS)}`;
}

export function bankName(code: string): string {
  return findBank(code)?.name ?? code;
}

export function accountLabel(account: BankAccount): string {
  return `${bankName(account.bankCode)} ${maskedNumber(account.accountNumber)}`;
}

export function methodName(kind: PaymentMethodKind): string {
  return t(`payments.method.${kind}` satisfies MessageKey);
}

export function methodNote(kind: PaymentMethodKind): string {
  return t(`payments.note.${kind}` satisfies MessageKey);
}

/** The branches whose transfer or VietQR takes payments into the account. */
export function branchesUsing(
  setup: PaymentSetup,
  accountId: string,
  names: ReadonlyMap<string, string>,
): string[] {
  return setup.branches
    .filter(({ methods }) =>
      methods.some((m) => isMethodIn(BANK_METHODS, m.kind) && m.bankAccountId === accountId),
    )
    .map(({ branchId }) => names.get(branchId) ?? branchId);
}
