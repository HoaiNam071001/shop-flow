import {
  PAYMENT_SETUP_CONFLICTS,
  errorResponseSchema,
  paymentSetupSchema,
  type BankAccountInput,
  type PaymentMethod,
  type PaymentMethodKind,
  type PaymentSetup,
} from '@shopflow/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { paymentsTestDatabaseUrl } from '@/config/env.payments-test';

import {
  startPaymentsDb,
  type FixtureRole,
  type PaymentsDbFixture,
} from './testing/payments-db-fixture';

const HTTP_REDIRECT = 300;
type Method = 'post' | 'put' | 'delete';

const VCB: BankAccountInput = {
  bankCode: 'VCB',
  accountNumber: '0123456789',
  accountName: 'CONG TY CA PHE LAN',
};
const CONFIG = {
  bankAccountId: null,
  transferPrefix: 'SF',
  allowManualConfirm: true,
  requireReference: false,
};

async function shop(fixture: PaymentsDbFixture) {
  const seed = await fixture.seed();
  const api = request(fixture.server);
  const headers = (role: FixtureRole) => ({
    'x-fixture-actor': seed.actorId,
    'x-fixture-role': role,
  });
  const send = (method: Method, path: string, body?: object, role: FixtureRole = 'owner') =>
    api[method](path).set(headers(role)).send(body);
  const setup = async (role: FixtureRole = 'owner'): Promise<PaymentSetup> =>
    paymentSetupSchema.parse((await api.get('/payment-setup').set(headers(role)).expect(200)).body);
  const write = async (method: Method, path: string, body?: object): Promise<PaymentSetup> => {
    const response = await send(method, path, body);
    if (response.status >= HTTP_REDIRECT) {
      throw new Error(`${method} ${path}: ${JSON.stringify(response.body)}`);
    }
    return paymentSetupSchema.parse(response.body);
  };
  const methods = `/branches/${seed.branchId}/payment-methods`;
  return { ...seed, api, headers, send, setup, write, methods };
}

function methodOf(setup: PaymentSetup, branchId: string, kind: PaymentMethodKind): PaymentMethod {
  const found = setup.branches
    .find((branch) => branch.branchId === branchId)
    ?.methods.find((method) => method.kind === kind);
  if (!found) {
    throw new Error(`No ${kind} in ${branchId}`);
  }
  return found;
}

function reason(body: unknown): unknown {
  return errorResponseSchema.parse(body).error.details;
}

describe.skipIf(paymentsTestDatabaseUrl === undefined)('payment setup (PostgreSQL HTTP)', () => {
  let fixture: PaymentsDbFixture;
  beforeAll(async () => {
    if (paymentsTestDatabaseUrl === undefined) {
      throw new Error('PAYMENTS_TEST_DATABASE_URL is required');
    }
    fixture = await startPaymentsDb(paymentsTestDatabaseUrl);
  });
  afterAll(async () => {
    await fixture.close();
  });

  it('when nothing was saved then every branch has only cash on and no rounding', async () => {
    const s = await shop(fixture);

    const setup = await s.setup();

    expect(setup.accounts).toEqual([]);
    expect(setup.rounding).toEqual({ unit: 0, mode: 'nearest' });
    expect(setup.branches.map(({ branchId }) => branchId)).toEqual([s.branchId, s.otherBranchId]);
    const enabled = setup.branches[0]?.methods.filter((method) => method.enabled);
    expect(enabled?.map(({ kind }) => kind)).toEqual(['cash']);
  });

  it('when a cashier reads then only their branch comes back', async () => {
    const s = await shop(fixture);

    const setup = await s.setup('cashier');

    expect(setup.branches.map(({ branchId }) => branchId)).toEqual([s.branchId]);
  });

  it('when a bank method is turned on without any account then it answers 409 no_account', async () => {
    const s = await shop(fixture);

    const response = await s.send('put', `${s.methods}/vietqr/enabled`, { enabled: true });

    expect(response.status).toBe(409);
    expect(reason(response.body)).toEqual({ reason: PAYMENT_SETUP_CONFLICTS.noAccount });
  });

  it('when an account is added and VietQR set up then the branch takes VietQR into it', async () => {
    const s = await shop(fixture);
    const withAccount = await s.write('post', '/bank-accounts', VCB);
    const accountId = withAccount.accounts[0]?.id ?? null;

    await s.write('put', `${s.methods}/vietqr`, { ...CONFIG, bankAccountId: accountId });
    const after = await s.write('put', `${s.methods}/vietqr/enabled`, { enabled: true });

    expect(methodOf(after, s.branchId, 'vietqr')).toMatchObject({
      enabled: true,
      bankAccountId: accountId,
      transferPrefix: 'SF',
    });
    expect(methodOf(after, s.otherBranchId, 'vietqr').enabled).toBe(false);
    const audits = await fixture.prisma.auditLog.count({
      where: { branchId: s.branchId, action: 'payment_method.update' },
    });
    expect(audits).toBe(2);
  });

  it('when cash is turned off or the wallet on then it answers 409', async () => {
    const s = await shop(fixture);

    const cash = await s.send('put', `${s.methods}/cash/enabled`, { enabled: false });
    const wallet = await s.send('put', `${s.methods}/wallet/enabled`, { enabled: true });

    expect(reason(cash.body)).toEqual({ reason: PAYMENT_SETUP_CONFLICTS.alwaysOn });
    expect(reason(wallet.body)).toEqual({ reason: PAYMENT_SETUP_CONFLICTS.unavailable });
  });

  it('when card is configured then account and prefix stay empty', async () => {
    const s = await shop(fixture);

    const after = await s.write('put', `${s.methods}/card`, { ...CONFIG, requireReference: true });

    expect(methodOf(after, s.branchId, 'card')).toMatchObject({
      bankAccountId: null,
      transferPrefix: '',
      requireReference: true,
    });
  });

  it('when the methods are reordered then the till order is stored for that branch', async () => {
    const s = await shop(fixture);
    const kinds: PaymentMethodKind[] = ['vietqr', 'cash', 'transfer', 'card', 'wallet'];

    const after = await s.write('put', `${s.methods}/order`, { kinds });

    const order = (branchId: string) =>
      after.branches
        .find((branch) => branch.branchId === branchId)
        ?.methods.map(({ kind }) => kind);
    expect(order(s.branchId)).toEqual(kinds);
    expect(order(s.otherBranchId)).toEqual(['cash', 'transfer', 'vietqr', 'card', 'wallet']);
  });

  it('when an account is used or repeated then it cannot be deleted or added again', async () => {
    const s = await shop(fixture);
    const withAccount = await s.write('post', '/bank-accounts', VCB);
    const accountId = withAccount.accounts[0]?.id ?? '';
    await s.write('put', `${s.methods}/transfer`, { ...CONFIG, bankAccountId: accountId });

    const again = await s.send('post', '/bank-accounts', VCB);
    const remove = await s.send('delete', `/bank-accounts/${accountId}`);

    expect(reason(again.body)).toEqual({ reason: PAYMENT_SETUP_CONFLICTS.accountTaken });
    expect(reason(remove.body)).toEqual({ reason: PAYMENT_SETUP_CONFLICTS.accountInUse });
  });

  it('when a branch manager or a cashier writes then it is refused', async () => {
    const s = await shop(fixture);

    const manager = await s.send(
      'put',
      '/payment-setup/rounding',
      { unit: 500, mode: 'up' },
      'manager',
    );
    const cashier = await s.send('post', '/bank-accounts', VCB, 'cashier');

    expect(manager.status).toBe(403);
    expect(cashier.status).toBe(403);
  });

  it('when the owner sets rounding then it applies to the organization', async () => {
    const s = await shop(fixture);

    await s.write('put', '/payment-setup/rounding', { unit: 500, mode: 'up' });

    expect((await s.setup('cashier')).rounding).toEqual({ unit: 500, mode: 'up' });
  });
});
