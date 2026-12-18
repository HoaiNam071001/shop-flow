import { PAGE_SIZE_MAX } from '@shopflow/contracts';
import type { z } from 'zod';

import { getJson } from '@/lib/api-client';

type Request = { token: string; signal: AbortSignal };
type PageSchema<T> = z.ZodType<{ items: T[]; nextCursor: string | null }, z.ZodTypeDef, unknown>;

/** Reads every page of a cursor-paginated list, at the largest page size the API allows. */
export async function pages<T>(
  path: string,
  schema: PageSchema<T>,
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
