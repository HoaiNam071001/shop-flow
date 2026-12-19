import { z } from 'zod';

export const ATTRIBUTE_URL_MAX_LENGTH = 2000;
export const IMAGE_URL_MAX_LENGTH = 2048;

const httpsUrl = z
  .string()
  .regex(/^https:\/\/[^/\s\\?#][^\s\\]*$/)
  .url();

export const attributeUrlSchema = httpsUrl.max(ATTRIBUTE_URL_MAX_LENGTH);

/**
 * A product picture: an absolute https URL (object storage, CDN) or a path on the web app itself
 * (`/demo/products/banh-mi.webp`). Uploading is not built yet; this only stores where it lives.
 */
export const imageUrlSchema = z
  .string()
  .max(IMAGE_URL_MAX_LENGTH)
  .regex(/^(https:\/\/[^\s]+|\/[^/\s][^\s]*)$/, 'Use an https URL or a path starting with /');

export const attributeImageSchema = imageUrlSchema.pipe(
  z.union([httpsUrl, z.string().regex(/^\/[^/\s\\][^\s\\]*$/)]),
);
