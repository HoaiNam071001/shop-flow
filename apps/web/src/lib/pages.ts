import { PAGE_SIZE_MAX } from '@shopflow/contracts';
import type { z } from 'zod';

import { getJson } from './api-client';
import { API_PREFIX } from './api-constants';
export type Access = { token: string; userId: string };
export type Request = { token: string; signal: AbortSignal };
export const branchesPath = API_PREFIX + '/branches';
export async function pages<T>(
  path: string,
  schema: z.ZodType<{ items: T[]; nextCursor: string | null }, z.ZodTypeDef, unknown>,
  request: Request,
  filters: Record<string, string> = {},
): Promise<T[]> {
  const params = new URLSearchParams({ ...filters, limit: String(PAGE_SIZE_MAX) });
  const results: T[] = [];
  for (;;) {
    const page = await getJson(path + '?' + params.toString(), schema, request);
    results.push(...page.items);
    if (!page.nextCursor) {
      return results;
    }
    params.set('cursor', page.nextCursor);
  }
}
