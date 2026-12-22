import { z } from 'zod';

const paymentsTestEnv = z.object({ PAYMENTS_TEST_DATABASE_URL: z.string().url().optional() });

// The payment setup integration suite uses a disposable PostgreSQL database with migrations applied.
export const paymentsTestDatabaseUrl = paymentsTestEnv.parse(
  process.env,
).PAYMENTS_TEST_DATABASE_URL;
