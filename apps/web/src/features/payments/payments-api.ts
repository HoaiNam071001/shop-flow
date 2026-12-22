import {
  paymentSetupSchema,
  type BankAccountInput,
  type PaymentMethodInput,
  type PaymentMethodKind,
  type PaymentRounding,
  type PaymentSetup,
} from '@shopflow/contracts';

import { deleteJson, getJson, postJson, putJson } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';
import { BRANCHES_PATH } from '@/lib/branches';

export type PaymentsCaller = { token: string; userId: string };

/** One A53 write. Every write answers the whole payment setup. */
export type PaymentWrite =
  | { kind: 'enable'; branchId: string; method: PaymentMethodKind; enabled: boolean }
  | { kind: 'configure'; branchId: string; method: PaymentMethodKind; input: PaymentMethodInput }
  | { kind: 'arrange'; branchId: string; kinds: PaymentMethodKind[] }
  | { kind: 'rounding'; rounding: PaymentRounding }
  | { kind: 'createAccount'; input: BankAccountInput }
  | { kind: 'updateAccount'; id: string; input: BankAccountInput }
  | { kind: 'deleteAccount'; id: string };

const SETUP_PATH = `${API_PREFIX}/payment-setup`;
const ACCOUNTS_PATH = `${API_PREFIX}/bank-accounts`;
const methodsPath = (branchId: string): string => `${BRANCHES_PATH}/${branchId}/payment-methods`;

export function setupKey({ userId }: PaymentsCaller): readonly string[] {
  return [SETUP_PATH, userId];
}

export function getSetup(caller: PaymentsCaller, signal: AbortSignal): Promise<PaymentSetup> {
  return getJson(SETUP_PATH, paymentSetupSchema, { token: caller.token, signal });
}

type Target = { method: 'POST' | 'PUT' | 'DELETE'; url: string; body?: unknown };

function target(write: PaymentWrite): Target {
  switch (write.kind) {
    case 'enable':
      return {
        method: 'PUT',
        url: `${methodsPath(write.branchId)}/${write.method}/enabled`,
        body: { enabled: write.enabled },
      };
    case 'configure':
      return {
        method: 'PUT',
        url: `${methodsPath(write.branchId)}/${write.method}`,
        body: write.input,
      };
    case 'arrange':
      return {
        method: 'PUT',
        url: `${methodsPath(write.branchId)}/order`,
        body: { kinds: write.kinds },
      };
    case 'rounding':
      return { method: 'PUT', url: `${SETUP_PATH}/rounding`, body: write.rounding };
    case 'createAccount':
      return { method: 'POST', url: ACCOUNTS_PATH, body: write.input };
    case 'updateAccount':
      return { method: 'PUT', url: `${ACCOUNTS_PATH}/${write.id}`, body: write.input };
    case 'deleteAccount':
      return { method: 'DELETE', url: `${ACCOUNTS_PATH}/${write.id}` };
    default:
      return write satisfies never;
  }
}

export function sendWrite(caller: PaymentsCaller, write: PaymentWrite): Promise<PaymentSetup> {
  const { method, url, body } = target(write);
  const options = { token: caller.token, body };
  if (method === 'DELETE') {
    return deleteJson(url, paymentSetupSchema, caller.token);
  }
  return method === 'POST'
    ? postJson(url, paymentSetupSchema, options)
    : putJson(url, paymentSetupSchema, options);
}
