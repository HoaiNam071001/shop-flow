import { z } from 'zod';

export const healthStatusSchema = z.enum(['ok', 'degraded']);

export const healthResponseSchema = z.object({
  status: healthStatusSchema,
  checks: z.record(z.string(), z.enum(['up', 'down'])).optional(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
