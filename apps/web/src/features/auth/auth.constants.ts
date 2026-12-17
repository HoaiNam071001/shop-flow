export const REFRESH_TOKEN_STORAGE_KEY = 'shopflow.refreshToken';
export const MS_PER_SECOND = 1000;
/** Renew the access token this long before it expires. */
export const REFRESH_LEAD_SECONDS = 60;
/** Never retry faster than this, so a short-lived token cannot cause a refresh loop. */
export const MIN_REFRESH_DELAY_MS = 5000;
/** HTTP status that means "the credentials are no good", as opposed to a network or server fault. */
export const HTTP_UNAUTHORIZED = 401;
