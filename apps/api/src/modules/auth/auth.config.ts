import { getEnv } from '@/config/env';

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');

export type AuthConfig = {
  accessSecret: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
};

export function authConfigFromEnv(): AuthConfig {
  const env = getEnv();
  return {
    accessSecret: env.JWT_ACCESS_SECRET,
    accessTtlSeconds: env.ACCESS_TOKEN_TTL_SECONDS,
    refreshTtlSeconds: env.REFRESH_TOKEN_TTL_SECONDS,
  };
}
