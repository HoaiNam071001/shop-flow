export const DEFAULT_API_PORT = 3000;
export const DEVELOPMENT_ENV = 'development';
export const DEFAULT_CORS_ORIGIN = 'http://localhost:5173';
export const REQUEST_ID_HEADER = 'x-request-id';
/** Incoming request ids are reused only when short and safe to log. */
export const REQUEST_ID_PATTERN = /^[\w-]{1,64}$/;
export const HTTP_PATHS_WITHOUT_PREFIX = ['health', 'health/ready'];
export const API_PREFIX = 'api/v1';
export const JWT_SECRET_MIN_LENGTH = 32;
export const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
