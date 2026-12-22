import {
  bankAccountInputSchema,
  defaultPaymentMethod,
  paymentMethodEnabledSchema,
  paymentMethodInputSchema,
  paymentMethodOrderSchema,
  paymentRoundingSchema,
  paymentSetupSchema,
  PAYMENT_METHOD_KINDS,
  type BankAccount,
  type PaymentMethod,
  type PaymentSetup,
} from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, type queries } from '@testing-library/react';
import type { userEvent } from '@testing-library/user-event';
import { createElement, Fragment, type ReactNode } from 'react';
import { afterEach, vi } from 'vitest';

import { PaymentsScreen } from './PaymentsScreen';
import type { PaymentsTab } from './use-payments-screen';

const UUID_SUFFIX_LENGTH = 12;
const ADDED_BASE = 900;
const CONFLICT = 409;
const NOT_FOUND = 404;
const BRANCH_BASE = 1;
const ACCOUNT_BASE = 10;

export function fixtureId(value: number): string {
  return `0198a000-0000-7000-8000-${String(value).padStart(UUID_SUFFIX_LENGTH, '0')}`;
}

export const CENTER = { id: fixtureId(BRANCH_BASE), name: 'CN Trung tâm' };
export const DISTRICT = { id: fixtureId(BRANCH_BASE + 1), name: 'CN Quận 7' };
export const VCB: BankAccount = {
  id: fixtureId(ACCOUNT_BASE),
  bankCode: 'VCB',
  accountNumber: '0123456789',
  accountName: 'CONG TY TNHH CA PHE LAN',
};
export const MB: BankAccount = {
  id: fixtureId(ACCOUNT_BASE + 1),
  bankCode: 'MB',
  accountNumber: '9876543210',
  accountName: 'NGUYEN THI LAN',
};

function methods(changes: Partial<Record<PaymentMethod['kind'], Partial<PaymentMethod>>>) {
  return PAYMENT_METHOD_KINDS.map((kind) => ({ ...defaultPaymentMethod(kind), ...changes[kind] }));
}

/** Every method as a branch that never saved one has it: only cash on. */
export const DEFAULT_METHODS = PAYMENT_METHOD_KINDS.map((kind) => defaultPaymentMethod(kind));

/** The centre takes transfers into VCB and has VietQR on with no account; MB is unused. */
export const SETUP: PaymentSetup = {
  accounts: [VCB, MB],
  rounding: { unit: 0, mode: 'nearest' },
  branches: [
    {
      branchId: CENTER.id,
      methods: methods({
        transfer: { enabled: true, bankAccountId: VCB.id, transferPrefix: 'SF' },
        vietqr: { enabled: true },
      }),
    },
    { branchId: DISTRICT.id, methods: methods({}) },
  ],
};

type Request = [url: string, init: RequestInit];
export type Respond = (url: URL, init: RequestInit) => Response | Promise<Response>;
type Write = { method: string; path: string; body: unknown };
type Handler = (setup: PaymentSetup, write: Write, nextId: () => string) => PaymentSetup | Response;

function bodyOf(init: RequestInit): unknown {
  return typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
}

function conflict(reason: string): Response {
  return Response.json(
    { error: { code: 'CONFLICT', message: 'conflict', details: { reason } } },
    { status: CONFLICT },
  );
}

/** `branches/<id>/payment-methods/<rest>` → branch id and rest. */
function methodPath(path: string): { branchId: string; rest: string[] } {
  const [, branchId = '', , ...rest] = path.split('/');
  return { branchId, rest };
}

function changeMethod(setup: PaymentSetup, path: string, change: Partial<PaymentMethod>) {
  const { branchId, rest } = methodPath(path);
  return {
    ...setup,
    branches: setup.branches.map((branch) =>
      branch.branchId === branchId
        ? {
            ...branch,
            methods: branch.methods.map((m) => (m.kind === rest[0] ? { ...m, ...change } : m)),
          }
        : branch,
    ),
  };
}

function arrange(setup: PaymentSetup, { path, body }: Write): PaymentSetup {
  const { branchId } = methodPath(path);
  const { kinds } = paymentMethodOrderSchema.parse(body);
  return {
    ...setup,
    branches: setup.branches.map((branch) =>
      branch.branchId === branchId
        ? {
            ...branch,
            methods: kinds.map(
              (kind) => branch.methods.find((m) => m.kind === kind) ?? defaultPaymentMethod(kind),
            ),
          }
        : branch,
    ),
  };
}

function deleteAccount(setup: PaymentSetup, { path }: Write): PaymentSetup | Response {
  const id = path.split('/')[1];
  const used = setup.branches.some((branch) => branch.methods.some((m) => m.bankAccountId === id));
  return used
    ? conflict('account_in_use')
    : { ...setup, accounts: setup.accounts.filter((account) => account.id !== id) };
}

const HANDLERS: { matches: (write: Write) => boolean; apply: Handler }[] = [
  {
    matches: (w) => w.path.endsWith('/order'),
    apply: arrange,
  },
  {
    matches: (w) => w.path.endsWith('/enabled'),
    apply: (setup, { path, body }) =>
      changeMethod(setup, path, paymentMethodEnabledSchema.parse(body)),
  },
  {
    matches: (w) => w.path.includes('/payment-methods/'),
    apply: (setup, { path, body }) =>
      changeMethod(setup, path, paymentMethodInputSchema.parse(body)),
  },
  {
    matches: (w) => w.path === 'payment-setup/rounding',
    apply: (setup, { body }) => ({ ...setup, rounding: paymentRoundingSchema.parse(body) }),
  },
  {
    matches: (w) => w.method === 'POST' && w.path === 'bank-accounts',
    apply: (setup, { body }, nextId) => ({
      ...setup,
      accounts: [...setup.accounts, { ...bankAccountInputSchema.parse(body), id: nextId() }],
    }),
  },
  { matches: (w) => w.method === 'DELETE', apply: deleteAccount },
];

/** Path after the API prefix, e.g. `bank-accounts/<id>`. */
function apiPath(url: URL): string {
  return url.pathname.replace(/^.*?\/v1\//, '');
}

/** A small stand-in for the API: writes change the setup and answer it, like the server. */
export function memoryApi(initial: PaymentSetup = SETUP): Respond {
  let setup = structuredClone(initial);
  let next = ADDED_BASE;
  const nextId = (): string => fixtureId(next++);
  return (url, init) => {
    const method = init.method ?? 'GET';
    if (method === 'GET') {
      return Response.json(paymentSetupSchema.parse(setup));
    }
    const write = { method, path: apiPath(url), body: bodyOf(init) };
    const handler = HANDLERS.find(({ matches }) => matches(write));
    const result = handler
      ? handler.apply(setup, write, nextId)
      : new Response(null, { status: NOT_FOUND });
    if (result instanceof Response) {
      return result;
    }
    setup = result;
    return Response.json(paymentSetupSchema.parse(setup));
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

type Options = { manage?: boolean; tab?: PaymentsTab };

export function mount(
  respond: Respond,
  { manage = true, tab = 'methods' }: Options = {},
): ReturnType<typeof vi.fn<(...request: Request) => ReturnType<Respond>>> {
  const request = vi.fn((url: string, init: RequestInit) => respond(new URL(url), init));
  vi.stubGlobal('fetch', request);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const frame = (actions: ReactNode, content: ReactNode): ReactNode =>
    createElement(Fragment, null, createElement('header', null, actions), content);
  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(PaymentsScreen, {
        caller: { token: 'token', userId: 'tester' },
        manage,
        readOnly: manage ? undefined : 'payments.readOnly',
        initialTab: tab,
        branches: [CENTER, DISTRICT],
        branchId: CENTER.id,
        frame,
      }),
    ),
  );
  return request;
}

export function writes(calls: Request[]): { path: string; method?: string; body: unknown }[] {
  return calls
    .filter(([, init]) => init.method !== undefined && init.method !== 'GET')
    .map(([url, init]) => ({
      path: apiPath(new URL(url)),
      method: init.method,
      body: bodyOf(init),
    }));
}

export type User = ReturnType<typeof userEvent.setup>;

export function rowOf(name: RegExp): ReturnType<typeof within<typeof queries>> {
  return within(screen.getByRole('row', { name }));
}

export async function choose(user: User, label: string, option: string): Promise<void> {
  await user.click(screen.getByRole('combobox', { name: (name) => name.startsWith(label) }));
  await user.click(screen.getByRole('option', { name: option }));
}
