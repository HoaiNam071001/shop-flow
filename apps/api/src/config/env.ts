import { z } from 'zod';

import {
  DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
  DEFAULT_API_PORT,
  DEFAULT_CORS_ORIGIN,
  DEFAULT_REFRESH_TOKEN_TTL_SECONDS,
  DEVELOPMENT_ENV,
  JWT_SECRET_MIN_LENGTH,
} from './constants';

const envSchema = z.object({
  NODE_ENV: z.enum([DEVELOPMENT_ENV, 'test', 'production']).default(DEVELOPMENT_ENV),
  API_PORT: z.coerce.number().int().positive().default(DEFAULT_API_PORT),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CORS_ORIGIN: z.string().default(DEFAULT_CORS_ORIGIN),
  JWT_ACCESS_SECRET: z.string().min(JWT_SECRET_MIN_LENGTH),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_ACCESS_TOKEN_TTL_SECONDS),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_REFRESH_TOKEN_TTL_SECONDS),
});

export type Env = z.infer<typeof envSchema>;

export class InvalidEnvError extends Error {
  readonly code = 'INVALID_ENV';

  constructor(readonly issues: string[]) {
    super(`Invalid environment variables: ${issues.join('; ')}`);
    this.name = 'InvalidEnvError';
  }
}

/** Validates the environment once at startup. Fails fast with every problem listed. */
export function loadEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new InvalidEnvError(
      result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
    );
  }
  return result.data;
}

let cached: Env | undefined;

/** The validated environment. The only place that reads process.env. */
export function getEnv(): Env {
  cached ??= loadEnv(process.env);
  return cached;
}
