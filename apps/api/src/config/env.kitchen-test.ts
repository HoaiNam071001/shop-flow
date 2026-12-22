import { z } from 'zod';

const kitchenTestEnv = z.object({ KITCHEN_TEST_DATABASE_URL: z.string().url().optional() });

// The kitchen setup integration suite uses a disposable PostgreSQL database with migrations applied.
export const kitchenTestDatabaseUrl = kitchenTestEnv.parse(process.env).KITCHEN_TEST_DATABASE_URL;
