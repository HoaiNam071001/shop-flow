import { type z } from 'zod';

import { env } from '@/config/env';

export class ApiRequestError extends Error {
  constructor(readonly status: number) {
    super(`API request failed with status ${String(status)}`);
    this.name = 'ApiRequestError';
  }
}

/** GET a JSON resource and validate it against the shared contract schema. */
export async function getJson<T extends z.ZodTypeAny>(
  path: string,
  schema: T,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  const response = await fetch(`${env.VITE_API_URL}${path}`, { signal });
  if (!response.ok) {
    throw new ApiRequestError(response.status);
  }
  const body: unknown = await response.json();
  return schema.parse(body) as z.output<T>;
}
