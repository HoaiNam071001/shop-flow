import { errorResponseSchema, type ErrorCode } from '@shopflow/contracts';
import { type z } from 'zod';

import { env } from '@/config/env';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    /** Stable code from the API error envelope, when the response had one. */
    readonly code?: ErrorCode,
  ) {
    super(`API request failed with status ${String(status)}`);
    this.name = 'ApiRequestError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
  /** Access token. Sent as `Authorization: Bearer`. */
  token?: string;
  signal?: AbortSignal;
};

async function toRequestError(response: Response): Promise<ApiRequestError> {
  // A body that is not our error envelope (proxy page, empty body) still yields a typed error.
  const parsed = errorResponseSchema.safeParse(await response.json().catch(() => undefined));
  return new ApiRequestError(response.status, parsed.success ? parsed.data.error.code : undefined);
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers = new Headers();
  if (options.body !== undefined) {
    headers.set('content-type', 'application/json');
  }
  if (options.token !== undefined) {
    headers.set('authorization', `Bearer ${options.token}`);
  }
  const response = await fetch(`${env.VITE_API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });
  if (!response.ok) {
    throw await toRequestError(response);
  }
  return response;
}

async function parseWith<T extends z.ZodTypeAny>(
  response: Response,
  schema: T,
): Promise<z.output<T>> {
  const body: unknown = await response.json();
  return schema.parse(body) as z.output<T>;
}

/** GET a JSON resource and validate it against the shared contract schema. */
export async function getJson<T extends z.ZodTypeAny>(
  path: string,
  schema: T,
  options: Pick<RequestOptions, 'token' | 'signal'> = {},
): Promise<z.output<T>> {
  return parseWith(await send(path, options), schema);
}

/** POST a JSON body and validate the JSON answer against the shared contract schema. */
export async function postJson<T extends z.ZodTypeAny>(
  path: string,
  schema: T,
  options: Pick<RequestOptions, 'body' | 'token' | 'signal'>,
): Promise<z.output<T>> {
  return parseWith(await send(path, { ...options, method: 'POST' }), schema);
}

/** POST a JSON body to an endpoint that answers without a body (204). */
export async function postEmpty(
  path: string,
  options: Pick<RequestOptions, 'body' | 'token' | 'signal'>,
): Promise<void> {
  await send(path, { ...options, method: 'POST' });
}
