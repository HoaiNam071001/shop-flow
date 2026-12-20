import { errorResponseSchema, type ErrorCode } from '@shopflow/contracts';
import { type z } from 'zod';

import { env } from '@/config/env';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    /** Stable code from the API error envelope, when the response had one. */
    readonly code?: ErrorCode,
    /** `details` of the API error envelope, for errors that say what to fix. */
    readonly details?: unknown,
    readonly serverMessage?: string,
  ) {
    super(`API request failed with status ${String(status)}`);
    this.name = 'ApiRequestError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Access token. Sent as `Authorization: Bearer`. */
  token?: string;
  signal?: AbortSignal;
};

async function toRequestError(response: Response): Promise<ApiRequestError> {
  // A body that is not our error envelope (proxy page, empty body) still yields a typed error.
  const parsed = errorResponseSchema.safeParse(await response.json().catch(() => undefined));
  return parsed.success
    ? new ApiRequestError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.details,
        parsed.data.error.message,
      )
    : new ApiRequestError(response.status);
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

/** A schema that turns unknown JSON into `Output`. Keeps `parse` typed instead of `any`. */
type JsonSchema<Output> = z.ZodType<Output, z.ZodTypeDef, unknown>;

async function parseWith<Output>(response: Response, schema: JsonSchema<Output>): Promise<Output> {
  const body: unknown = await response.json();
  return schema.parse(body);
}

/** GET a JSON resource and validate it against the shared contract schema. */
export async function getJson<Output>(
  path: string,
  schema: JsonSchema<Output>,
  options: Pick<RequestOptions, 'token' | 'signal'> = {},
): Promise<Output> {
  return parseWith(await send(path, options), schema);
}

/** POST a JSON body and validate the JSON answer against the shared contract schema. */
export async function postJson<Output>(
  path: string,
  schema: JsonSchema<Output>,
  options: Pick<RequestOptions, 'body' | 'token' | 'signal'>,
): Promise<Output> {
  return parseWith(await send(path, { ...options, method: 'POST' }), schema);
}

/** POST a JSON body to an endpoint that answers without a body (204). */
export async function postEmpty(
  path: string,
  options: Pick<RequestOptions, 'body' | 'token' | 'signal'>,
): Promise<void> {
  await send(path, { ...options, method: 'POST' });
}
export async function patchJson<Output>(
  path: string,
  schema: JsonSchema<Output>,
  options: Pick<RequestOptions, 'body' | 'token' | 'signal'>,
): Promise<Output> {
  return parseWith(await send(path, { ...options, method: 'PATCH' }), schema);
}

export async function writeEmpty(
  path: string,
  options: RequestOptions & { method: 'PUT' | 'DELETE' },
): Promise<void> {
  await send(path, options);
}
export async function putJson<Output>(
  path: string,
  schema: JsonSchema<Output>,
  options: Pick<RequestOptions, 'body' | 'token' | 'signal'>,
): Promise<Output> {
  return parseWith(await send(path, { ...options, method: 'PUT' }), schema);
}
export async function deleteJson<T>(
  path: string,
  schema: JsonSchema<T>,
  token: string,
): Promise<T> {
  return parseWith(await send(path, { method: 'DELETE', token }), schema);
}
