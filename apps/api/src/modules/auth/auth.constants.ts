export const ACCESS_TOKEN_ALGORITHM = 'HS256';
export const ACCESS_TOKEN_TYPE = 'access';
/** 48 random bytes = 384 bits, far beyond guessable. */
export const REFRESH_TOKEN_BYTES = 48;
export const BEARER_PREFIX = 'Bearer ';
export const MS_PER_SECOND = 1000;
export const IS_PUBLIC_KEY = 'auth:isPublic';
export const PERMISSIONS_KEY = 'auth:requiredPermissions';
/** Hashed once to spend the same time on an unknown email as on a wrong password. */
export const TIMING_DUMMY_PASSWORD = 'shopflow-timing-dummy-password';
