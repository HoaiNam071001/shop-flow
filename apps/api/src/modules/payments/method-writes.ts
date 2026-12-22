import {
  ALWAYS_ON_METHODS,
  BANK_METHODS,
  CONFIGURABLE_METHODS,
  isMethodIn,
  PAYMENT_SETUP_CONFLICTS,
  UNAVAILABLE_METHODS,
  type PaymentMethod,
  type PaymentMethodInput,
  type PaymentMethodKind,
  type PaymentRounding,
  type PaymentSetup,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS } from '@/modules/audit';

import { invalidTargets, notFound, setupConflict } from './payment-errors';
import { recordChange, type PaymentWrite } from './payment-write';

export type MethodTarget = { branchId: string; kind: PaymentMethodKind };

const RESOURCE = 'payment_method';

function methodsOf(before: PaymentSetup, branchId: string): PaymentMethod[] {
  const branch = before.branches.find((item) => item.branchId === branchId);
  if (!branch) {
    throw notFound('Branch');
  }
  return branch.methods;
}

/** Saves one method of a branch, creating its row (at its current place) the first time. */
async function saveMethod(
  write: PaymentWrite,
  before: PaymentSetup,
  target: MethodTarget,
  next: PaymentMethod,
): Promise<void> {
  const methods = methodsOf(before, target.branchId);
  const previous = methods.find((method) => method.kind === target.kind);
  const { kind: _kind, ...fields } = next;
  await write.tx.branchPaymentMethod.upsert({
    where: { branchId_kind: target },
    create: {
      organizationId: write.organizationId,
      ...target,
      ...fields,
      sort: methods.findIndex((method) => method.kind === target.kind),
    },
    update: fields,
  });
  await recordChange(write, {
    branchId: target.branchId,
    action: AUDIT_ACTIONS.PAYMENT_METHOD_UPDATED,
    resourceType: RESOURCE,
    resourceId: target.kind,
    before: previous,
    after: next,
  });
}

function current(before: PaymentSetup, target: MethodTarget): PaymentMethod {
  const method = methodsOf(before, target.branchId).find((item) => item.kind === target.kind);
  if (!method) {
    throw notFound('Payment method');
  }
  return method;
}

/** Cash stays on, the wallet stays off, bank methods need at least one account to turn on. */
function checkEnable(before: PaymentSetup, kind: PaymentMethodKind, enabled: boolean): void {
  if (!enabled && isMethodIn(ALWAYS_ON_METHODS, kind)) {
    throw setupConflict('Cash is always on', PAYMENT_SETUP_CONFLICTS.alwaysOn);
  }
  if (enabled && isMethodIn(UNAVAILABLE_METHODS, kind)) {
    throw setupConflict('This method is not available yet', PAYMENT_SETUP_CONFLICTS.unavailable);
  }
  if (enabled && isMethodIn(BANK_METHODS, kind) && before.accounts.length === 0) {
    throw setupConflict('Add a receiving account first', PAYMENT_SETUP_CONFLICTS.noAccount);
  }
}

export async function setMethodEnabled(
  write: PaymentWrite,
  before: PaymentSetup,
  target: MethodTarget,
  enabled: boolean,
): Promise<void> {
  checkEnable(before, target.kind, enabled);
  await saveMethod(write, before, target, { ...current(before, target), enabled });
}

/** Account and prefix only mean something for bank methods; card keeps them empty. */
export async function configureMethod(
  write: PaymentWrite,
  before: PaymentSetup,
  target: MethodTarget,
  input: PaymentMethodInput,
): Promise<void> {
  if (!isMethodIn(CONFIGURABLE_METHODS, target.kind)) {
    throw setupConflict('This method has nothing to set', PAYMENT_SETUP_CONFLICTS.notConfigurable);
  }
  const bank = isMethodIn(BANK_METHODS, target.kind);
  const accountId = bank ? input.bankAccountId : null;
  if (accountId !== null && !before.accounts.some((account) => account.id === accountId)) {
    throw invalidTargets({ bankAccountId: [accountId] });
  }
  await saveMethod(write, before, target, {
    ...current(before, target),
    bankAccountId: accountId,
    transferPrefix: bank ? input.transferPrefix : '',
    allowManualConfirm: input.allowManualConfirm,
    requireReference: input.requireReference,
  });
}

/** Stores the till order of every method of the branch. */
export async function arrangeMethods(
  write: PaymentWrite,
  before: PaymentSetup,
  branchId: string,
  kinds: PaymentMethodKind[],
): Promise<void> {
  const methods = methodsOf(before, branchId);
  for (const [sort, kind] of kinds.entries()) {
    await write.tx.branchPaymentMethod.upsert({
      where: { branchId_kind: { branchId, kind } },
      create: {
        organizationId: write.organizationId,
        branchId,
        ...current(before, { branchId, kind }),
        sort,
      },
      update: { sort },
    });
  }
  await recordChange(write, {
    branchId,
    action: AUDIT_ACTIONS.PAYMENT_METHODS_ARRANGED,
    resourceType: RESOURCE,
    before: methods.map((method) => method.kind),
    after: kinds,
  });
}

export async function setRounding(
  write: PaymentWrite,
  before: PaymentSetup,
  rounding: PaymentRounding,
): Promise<void> {
  const data = { roundingUnit: rounding.unit, roundingMode: rounding.mode };
  await write.tx.paymentSettings.upsert({
    where: { organizationId: write.organizationId },
    create: { organizationId: write.organizationId, ...data },
    update: data,
  });
  await recordChange(write, {
    action: AUDIT_ACTIONS.PAYMENT_ROUNDING_UPDATED,
    resourceType: 'payment_settings',
    before: before.rounding,
    after: rounding,
  });
}
