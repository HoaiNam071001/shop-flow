import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  REDIS_URL: z.string().url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

/** Validates the environment once at startup. The only place that reads process.env. */
export function getEnv(source: Record<string, string | undefined> = process.env): Env {
  return envSchema.parse(source);
}
