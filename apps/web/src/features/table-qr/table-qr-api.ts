import {
  PAGE_SIZE_MAX,
  tableQrIssuedSchema,
  tableQrPageSchema,
  tableQrSettingsSchema,
  type TableQr,
  type TableQrIssued,
  type TableQrSettings,
} from '@shopflow/contracts';

import { getJson, postJson, putJson } from '@/lib/api-client';
import { BRANCHES_PATH } from '@/lib/branches';

export type QrCaller = { token: string; userId: string; branchId: string };
export type QrList = { enabled: boolean; tables: TableQr[] };

const QR_LIST = 'table-qr';
const branchPath = (branchId: string): string => `${BRANCHES_PATH}/${branchId}`;

export function qrQueryKey({ userId, branchId }: QrCaller): readonly string[] {
  return [QR_LIST, userId, branchId];
}

/** Every page of the branch's tables, at the largest page size the API allows. */
export async function getTableQr(caller: QrCaller, signal: AbortSignal): Promise<QrList> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE_MAX) });
  const tables: TableQr[] = [];
  for (;;) {
    const url = `${branchPath(caller.branchId)}/${QR_LIST}?${params.toString()}`;
    const page = await getJson(url, tableQrPageSchema, { token: caller.token, signal });
    tables.push(...page.items);
    if (!page.nextCursor) {
      return { enabled: page.enabled, tables };
    }
    params.set('cursor', page.nextCursor);
  }
}

export function issueTableQr(caller: QrCaller, tableId: string): Promise<TableQrIssued> {
  const url = `${branchPath(caller.branchId)}/tables/${tableId}/qr`;
  return postJson(url, tableQrIssuedSchema, { token: caller.token });
}

export function setQrEnabled(caller: QrCaller, enabled: boolean): Promise<TableQrSettings> {
  const url = `${branchPath(caller.branchId)}/${QR_LIST}/settings`;
  return putJson(url, tableQrSettingsSchema, { token: caller.token, body: { enabled } });
}
