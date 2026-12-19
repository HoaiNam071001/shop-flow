import type { z } from 'zod';

import { getJson } from '@/lib/api-client';

export type CursorRequest = { token: string; signal: AbortSignal };
export async function all<T>(
  path: string,
  schema: z.ZodType<{ items: T[]; nextCursor: string | null }, z.ZodTypeDef, unknown>,
  options: CursorRequest,
): Promise<T[]> {
  const result: T[] = [];
  let url = path;
  while (url) {
    const page = await getJson(url, schema, options);
    result.push(...page.items);
    url =
      page.nextCursor === null
        ? ''
        : path + '?' + new URLSearchParams({ cursor: page.nextCursor }).toString();
  }
  return result;
}
