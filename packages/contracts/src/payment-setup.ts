import { z } from 'zod';

/**
 * Payment methods the system knows how to take. Each one needs its own code at the till (change
 * for cash, a QR for VietQR), so the list lives here; a branch only turns them on, orders them
 * and configures them (A53).
 */
export const PAYMENT_METHOD_KINDS = ['cash', 'transfer', 'vietqr', 'card', 'wallet'] as const;
/** Always on: a till must be able to take cash. */
export const ALWAYS_ON_METHODS = ['cash'] as const;
/** Not built yet (internal wallet, V2): shown, never turned on. */
export const UNAVAILABLE_METHODS = ['wallet'] as const;
/** Paid into a bank account, so they need one and a transfer note prefix. */
export const BANK_METHODS = ['transfer', 'vietqr'] as const;
/** Methods whose confirmation rules a manager sets. */
export const CONFIGURABLE_METHODS = ['transfer', 'vietqr', 'card'] as const;

/**
 * Banks a receiving account may belong to, with the NAPAS BIN that VietQR needs. Adding a bank is
 * one more line here.
 */
export const VIETQR_BANKS = [
  { code: 'VCB', name: 'Vietcombank', bin: '970436' },
  { code: 'TCB', name: 'Techcombank', bin: '970407' },
  { code: 'MB', name: 'MB Bank', bin: '970422' },
  { code: 'ACB', name: 'ACB', bin: '970416' },
  { code: 'BIDV', name: 'BIDV', bin: '970418' },
  { code: 'VPB', name: 'VPBank', bin: '970432' },
] as const;

/** Rounding of the amount to pay, organization wide. 0 means no rounding. */
const ROUND_TO_HUNDRED = 100;
const ROUND_TO_HALF_THOUSAND = 500;
const ROUND_TO_THOUSAND = 1000;
export const PAYMENT_ROUNDING_UNITS = [
  0,
  ROUND_TO_HUNDRED,
  ROUND_TO_HALF_THOUSAND,
  ROUND_TO_THOUSAND,
] as const;
export const PAYMENT_ROUNDING_MODES = ['nearest', 'down', 'up'] as const;

export const BANK_ACCOUNTS_MAX = 20;
export const ACCOUNT_NUMBER_MIN = 6;
export const ACCOUNT_NUMBER_MAX = 19;
export const ACCOUNT_NAME_MIN = 3;
export const ACCOUNT_NAME_MAX = 60;
export const TRANSFER_PREFIX_MAX = 8;

/** `details.reason` of the CONFLICT errors of the payment setup endpoints. */
export const PAYMENT_SETUP_CONFLICTS = {
  accountTaken: 'account_taken',
  accountInUse: 'account_in_use',
  limit: 'limit_reached',
  noAccount: 'no_account',
  alwaysOn: 'always_on',
  unavailable: 'unavailable',
  notConfigurable: 'not_configurable',
} as const;

const ACCOUNT_NUMBER_PATTERN = new RegExp(
  `^\\d{${String(ACCOUNT_NUMBER_MIN)},${String(ACCOUNT_NUMBER_MAX)}}$`,
);
/** Upper case Latin letters, digits and spaces: what banks hold as the account name. */
const ACCOUNT_NAME_PATTERN = /^[A-Z0-9 ]+$/;
const TRANSFER_PREFIX_PATTERN = new RegExp(`^[A-Za-z0-9]{0,${String(TRANSFER_PREFIX_MAX)}}$`);
const id = z.string().uuid();
const bankCodes = VIETQR_BANKS.map((bank) => bank.code);

export const paymentMethodKindSchema = z.enum(PAYMENT_METHOD_KINDS);
export const bankCodeSchema = z.string().refine((code) => bankCodes.some((c) => c === code));
export const roundingUnitSchema = z.union([
  z.literal(PAYMENT_ROUNDING_UNITS[0]),
  z.literal(PAYMENT_ROUNDING_UNITS[1]),
  z.literal(PAYMENT_ROUNDING_UNITS[2]),
  z.literal(PAYMENT_ROUNDING_UNITS[3]),
]);
export const roundingModeSchema = z.enum(PAYMENT_ROUNDING_MODES);

export const bankAccountInputSchema = z
  .object({
    bankCode: bankCodeSchema,
    accountNumber: z.string().trim().regex(ACCOUNT_NUMBER_PATTERN),
    accountName: z
      .string()
      .trim()
      .min(ACCOUNT_NAME_MIN)
      .max(ACCOUNT_NAME_MAX)
      .regex(ACCOUNT_NAME_PATTERN),
  })
  .strict();

export const bankAccountSchema = z.object({
  id,
  bankCode: z.string(),
  accountNumber: z.string(),
  accountName: z.string(),
});

export const paymentMethodSchema = z.object({
  kind: paymentMethodKindSchema,
  enabled: z.boolean(),
  bankAccountId: id.nullable(),
  transferPrefix: z.string(),
  allowManualConfirm: z.boolean(),
  requireReference: z.boolean(),
});

/** What a manager sets for one method. Account and prefix belong to bank methods only. */
export const paymentMethodInputSchema = z
  .object({
    bankAccountId: id.nullable(),
    transferPrefix: z.string().trim().regex(TRANSFER_PREFIX_PATTERN),
    allowManualConfirm: z.boolean(),
    requireReference: z.boolean(),
  })
  .strict();

export const paymentMethodEnabledSchema = z.object({ enabled: z.boolean() }).strict();
export const paymentMethodOrderSchema = z
  .object({ kinds: z.array(paymentMethodKindSchema).length(PAYMENT_METHOD_KINDS.length) })
  .strict()
  .refine(({ kinds }) => new Set(kinds).size === kinds.length, {
    message: 'Duplicate method',
    path: ['kinds'],
  });

export const paymentRoundingSchema = z
  .object({ unit: roundingUnitSchema, mode: roundingModeSchema })
  .strict();

/** The methods of one branch, in till order. */
export const branchPaymentMethodsSchema = z.object({
  branchId: id,
  methods: z.array(paymentMethodSchema),
});

/**
 * The whole A53 setup the caller may see: the organization's accounts and rounding, and the
 * methods of every branch in scope. Small and capped, so every write answers all of it.
 */
export const paymentSetupSchema = z.object({
  accounts: z.array(bankAccountSchema),
  rounding: paymentRoundingSchema,
  branches: z.array(branchPaymentMethodsSchema),
});

export type PaymentMethodKind = z.infer<typeof paymentMethodKindSchema>;
export type VietQrBank = (typeof VIETQR_BANKS)[number];
export type RoundingUnit = z.infer<typeof roundingUnitSchema>;
export type PaymentRoundingMode = z.infer<typeof roundingModeSchema>;
export type BankAccountInput = z.infer<typeof bankAccountInputSchema>;
export type BankAccount = z.infer<typeof bankAccountSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type PaymentMethodInput = z.infer<typeof paymentMethodInputSchema>;
export type PaymentMethodEnabled = z.infer<typeof paymentMethodEnabledSchema>;
export type PaymentMethodOrder = z.infer<typeof paymentMethodOrderSchema>;
export type PaymentRounding = z.infer<typeof paymentRoundingSchema>;
export type BranchPaymentMethods = z.infer<typeof branchPaymentMethodsSchema>;
export type PaymentSetup = z.infer<typeof paymentSetupSchema>;

/** Whether the kind is in one of the lists above. */
export function isMethodIn(list: readonly PaymentMethodKind[], kind: PaymentMethodKind): boolean {
  return list.includes(kind);
}

/** The settings of a method a branch has never saved: only cash on, card asks for a reference. */
export function defaultPaymentMethod(kind: PaymentMethodKind): PaymentMethod {
  return {
    kind,
    enabled: isMethodIn(ALWAYS_ON_METHODS, kind),
    bankAccountId: null,
    transferPrefix: '',
    allowManualConfirm: true,
    requireReference: kind === 'card',
  };
}

export function findBank(code: string): VietQrBank | undefined {
  return VIETQR_BANKS.find((bank) => bank.code === code);
}
