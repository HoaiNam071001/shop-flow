import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:3000'),
});

/** Browser-visible configuration, validated once. Only VITE_ variables reach the bundle. */
export const env = envSchema.parse(import.meta.env);
