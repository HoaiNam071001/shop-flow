import { z } from 'zod';

const floorTestEnv = z.object({ FLOOR_TEST_DATABASE_URL: z.string().url().optional() });

// The floor-plan integration suite uses a disposable PostgreSQL database with migrations applied.
export const floorTestDatabaseUrl = floorTestEnv.parse(process.env).FLOOR_TEST_DATABASE_URL;
