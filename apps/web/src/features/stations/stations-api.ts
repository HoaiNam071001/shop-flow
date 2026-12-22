import {
  kitchenSetupSchema,
  type KitchenSetup,
  type PrinterInput,
  type StationInput,
} from '@shopflow/contracts';

import { deleteJson, getJson, postJson, putJson } from '@/lib/api-client';
import { BRANCHES_PATH } from '@/lib/branches';

export type StationsCaller = { token: string; userId: string; branchId: string };

/** One A52 write. Every write answers the whole kitchen setup of the branch. */
export type SetupWrite =
  | { kind: 'createStation'; input: StationInput }
  | { kind: 'updateStation'; id: string; input: StationInput }
  | { kind: 'setActive'; id: string; isActive: boolean }
  | { kind: 'arrange'; ids: string[] }
  | { kind: 'setDefault'; stationId: string }
  | { kind: 'createPrinter'; input: PrinterInput }
  | { kind: 'updatePrinter'; id: string; input: PrinterInput }
  | { kind: 'deletePrinter'; id: string };

const SETUP = 'kitchen-setup';
const branchPath = (branchId: string): string => `${BRANCHES_PATH}/${branchId}`;

export function setupKey({ userId, branchId }: StationsCaller): readonly string[] {
  return [SETUP, userId, branchId];
}

export function getSetup(caller: StationsCaller, signal: AbortSignal): Promise<KitchenSetup> {
  const url = `${branchPath(caller.branchId)}/${SETUP}`;
  return getJson(url, kitchenSetupSchema, { token: caller.token, signal });
}

function target(write: SetupWrite): {
  method: 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
} {
  switch (write.kind) {
    case 'createStation':
      return { method: 'POST', path: 'stations', body: write.input };
    case 'updateStation':
      return { method: 'PUT', path: `stations/${write.id}`, body: write.input };
    case 'setActive':
      return {
        method: 'PUT',
        path: `stations/${write.id}/active`,
        body: { isActive: write.isActive },
      };
    case 'arrange':
      return { method: 'PUT', path: 'stations/order', body: { ids: write.ids } };
    case 'setDefault':
      return { method: 'PUT', path: 'stations/default', body: { stationId: write.stationId } };
    case 'createPrinter':
      return { method: 'POST', path: 'printers', body: write.input };
    case 'updatePrinter':
      return { method: 'PUT', path: `printers/${write.id}`, body: write.input };
    case 'deletePrinter':
      return { method: 'DELETE', path: `printers/${write.id}` };
    default:
      return write satisfies never;
  }
}

export function sendWrite(caller: StationsCaller, write: SetupWrite): Promise<KitchenSetup> {
  const { method, path, body } = target(write);
  const url = `${branchPath(caller.branchId)}/${path}`;
  const options = { token: caller.token, body };
  if (method === 'DELETE') {
    return deleteJson(url, kitchenSetupSchema, caller.token);
  }
  return method === 'POST'
    ? postJson(url, kitchenSetupSchema, options)
    : putJson(url, kitchenSetupSchema, options);
}
