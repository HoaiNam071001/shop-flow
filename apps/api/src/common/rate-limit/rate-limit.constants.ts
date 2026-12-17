export const RATE_LIMIT_METADATA_KEY = 'rateLimit:rules';
export const RATE_LIMIT_RETRY_AFTER_HEADER = 'Retry-After';
/** The in-memory store drops expired windows once it holds more keys than this. */
export const RATE_LIMIT_MAX_TRACKED_KEYS = 10_000;
