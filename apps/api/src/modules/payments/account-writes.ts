import {
  BANK_ACCOUNTS_MAX,
  PAYMENT_SETUP_CONFLICTS,
  type BankAccount,
  type BankAccountInput,
  type PaymentSetup,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS } from '@/modules/audit';

import { notFound, setupConflict } from './payment-errors';
import { recordChange, type PaymentWrite } from './payment-write';

const RESOURCE = 'bank_account';

function accountOf(before: PaymentSetup, id: string): BankAccount {
  const account = before.accounts.find((item) => item.id === id);
  if (!account) {
    throw notFound('Bank account');
  }
  return account;
}

function checkTaken(before: PaymentSetup, input: BankAccountInput, id?: string): void {
  const taken = before.accounts.some(
    (item) =>
      item.id !== id &&
      item.bankCode === input.bankCode &&
      item.accountNumber === input.accountNumber,
  );
  if (taken) {
    throw setupConflict('This account already exists', PAYMENT_SETUP_CONFLICTS.accountTaken);
  }
}

export async function createAccount(
  write: PaymentWrite,
  before: PaymentSetup,
  input: BankAccountInput,
): Promise<void> {
  if (before.accounts.length >= BANK_ACCOUNTS_MAX) {
    throw setupConflict('The organization has too many accounts', PAYMENT_SETUP_CONFLICTS.limit);
  }
  checkTaken(before, input);
  const created = await write.tx.bankAccount.create({
    data: { organizationId: write.organizationId, ...input },
    select: { id: true },
  });
  await recordChange(write, {
    action: AUDIT_ACTIONS.BANK_ACCOUNT_CREATED,
    resourceType: RESOURCE,
    resourceId: created.id,
    after: input,
  });
}

/** Past receipts keep the account they snapshotted, so editing one changes only what comes next. */
export async function updateAccount(
  write: PaymentWrite,
  before: PaymentSetup,
  id: string,
  input: BankAccountInput,
): Promise<void> {
  const previous = accountOf(before, id);
  checkTaken(before, input, id);
  await write.tx.bankAccount.update({
    where: { id, organizationId: write.organizationId },
    data: input,
  });
  await recordChange(write, {
    action: AUDIT_ACTIONS.BANK_ACCOUNT_UPDATED,
    resourceType: RESOURCE,
    resourceId: id,
    before: previous,
    after: input,
  });
}

/** An account a branch still takes payments into cannot go: that method must switch first. */
export async function deleteAccount(
  write: PaymentWrite,
  before: PaymentSetup,
  id: string,
): Promise<void> {
  const previous = accountOf(before, id);
  const uses = await write.tx.branchPaymentMethod.count({ where: { bankAccountId: id } });
  if (uses > 0) {
    throw setupConflict(
      'A payment method uses this account. Choose another account there first.',
      PAYMENT_SETUP_CONFLICTS.accountInUse,
    );
  }
  await write.tx.bankAccount.delete({ where: { id, organizationId: write.organizationId } });
  await recordChange(write, {
    action: AUDIT_ACTIONS.BANK_ACCOUNT_DELETED,
    resourceType: RESOURCE,
    resourceId: id,
    before: previous,
  });
}
