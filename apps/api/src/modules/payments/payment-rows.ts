import type { Prisma, PrismaClient } from '@prisma/client';
import {
  defaultPaymentMethod,
  PAYMENT_METHOD_KINDS,
  roundingUnitSchema,
  type BankAccount,
  type PaymentMethod,
  type PaymentMethodKind,
  type PaymentSetup,
} from '@shopflow/contracts';

import { type BranchScope } from '@/modules/auth';

type Db = Prisma.TransactionClient | PrismaClient;
type MethodRow = Prisma.BranchPaymentMethodGetPayload<object>;
type AccountRow = Prisma.BankAccountGetPayload<object>;

/**
 * Serializes every payment setup write of the organization on its row: accounts and rounding are
 * shared by all branches, and the account-in-use check must see a stable view.
 */
export async function lockOrganization(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM organizations WHERE id = ${organizationId}::uuid FOR UPDATE`;
}

function toAccount(row: AccountRow): BankAccount {
  const { id, bankCode, accountNumber, accountName } = row;
  return { id, bankCode, accountNumber, accountName };
}

function toMethod(kind: PaymentMethodKind, row: MethodRow | undefined): PaymentMethod {
  if (!row) {
    return defaultPaymentMethod(kind);
  }
  const { enabled, bankAccountId, transferPrefix, allowManualConfirm, requireReference } = row;
  return { kind, enabled, bankAccountId, transferPrefix, allowManualConfirm, requireReference };
}

/** Every known method of a branch in till order; a method never saved sorts by its list place. */
export function branchMethods(rows: readonly MethodRow[]): PaymentMethod[] {
  const place = (kind: PaymentMethodKind): number =>
    rows.find((row) => row.kind === kind)?.sort ?? PAYMENT_METHOD_KINDS.indexOf(kind);
  return [...PAYMENT_METHOD_KINDS]
    .sort(
      (a, b) =>
        place(a) - place(b) || PAYMENT_METHOD_KINDS.indexOf(a) - PAYMENT_METHOD_KINDS.indexOf(b),
    )
    .map((kind) =>
      toMethod(
        kind,
        rows.find((row) => row.kind === kind),
      ),
    );
}

export async function readSetup(
  db: Db,
  organizationId: string,
  scope: BranchScope,
): Promise<PaymentSetup> {
  const branchFilter = scope.kind === 'all' ? {} : { id: { in: [...scope.branchIds] } };
  const [accounts, settings, branches] = await Promise.all([
    db.bankAccount.findMany({ where: { organizationId }, orderBy: { createdAt: 'asc' } }),
    db.paymentSettings.findUnique({ where: { organizationId } }),
    db.branch.findMany({
      where: { organizationId, isActive: true, ...branchFilter },
      orderBy: { code: 'asc' },
      select: { id: true, paymentMethods: true },
    }),
  ]);
  return {
    accounts: accounts.map(toAccount),
    rounding: {
      unit: roundingUnitSchema.parse(settings?.roundingUnit ?? 0),
      mode: settings?.roundingMode ?? 'nearest',
    },
    branches: branches.map((branch) => ({
      branchId: branch.id,
      methods: branchMethods(branch.paymentMethods),
    })),
  };
}
