import { z } from 'zod';

import { MIGRATION_STATE, MIGRATION_STATUS } from './migration-status.constants';

const migrationSchema = z
  .object({
    name: z.string(),
    state: z.enum([
      MIGRATION_STATE.applied,
      MIGRATION_STATE.pending,
      MIGRATION_STATE.failed,
      MIGRATION_STATE.rolledBack,
      MIGRATION_STATE.databaseOnly,
    ]),
    appliedAt: z.string().datetime().nullable(),
  })
  .strict();

export const migrationStatusSchema = z
  .object({
    status: z.enum([MIGRATION_STATUS.upToDate, MIGRATION_STATUS.pending, MIGRATION_STATUS.problem]),
    pending: z.array(z.string()),
    migrations: z.array(migrationSchema),
    message: z.string().optional(),
  })
  .strict();

export type Migration = z.infer<typeof migrationSchema>;
export type MigrationStatusResponse = z.infer<typeof migrationStatusSchema>;

export type MigrationReport = {
  response: MigrationStatusResponse;
  failureLogs: ReadonlyMap<string, string>;
};
