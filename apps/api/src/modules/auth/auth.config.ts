import { getEnv } from '@/config/env';

import { REFRESH_REUSE_GRACE_SECONDS } from './auth.constants';

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');

export type AuthConfig = {
  accessSecret: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  /** How long after rotation a spent refresh token may still be replayed once. */
  refreshReuseGraceSeconds: number;
};

export function authConfigFromEnv(): AuthConfig {
  const env = getEnv();
  return {
    accessSecret: env.JWT_ACCESS_SECRET,
    accessTtlSeconds: env.ACCESS_TOKEN_TTL_SECONDS,
    refreshTtlSeconds: env.REFRESH_TOKEN_TTL_SECONDS,
    refreshReuseGraceSeconds: REFRESH_REUSE_GRACE_SECONDS,
  };
}
