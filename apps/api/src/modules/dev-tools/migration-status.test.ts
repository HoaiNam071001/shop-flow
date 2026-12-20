import { describe, expect, it } from 'vitest';

import { compareMigrations } from './migration-status';
import { migrationStatusSchema } from './migration-status.schema';

const FINISHED_AT = new Date('2026-12-20T10:00:00.000Z');
const ROLLED_BACK_AT = new Date('2026-12-20T11:00:00.000Z');
const APPLIED = { name: '01_applied', finishedAt: FINISHED_AT, rolledBackAt: null, logs: null };
const FAILED = { name: '03_failed', finishedAt: null, rolledBackAt: null, logs: 'failure' };
const ROLLED_BACK = { ...APPLIED, name: '04_rollback', rolledBackAt: ROLLED_BACK_AT };
const DB_ONLY = { ...APPLIED, name: '05_database_only' };
const PENDING = '02_pending';

describe('compareMigrations', () => {
  it('matches the five states, sorts by name, and reports pending names alongside anomalies', () => {
    const report = compareMigrations(
      [ROLLED_BACK.name, FAILED.name, PENDING, APPLIED.name],
      [ROLLED_BACK, DB_ONLY, FAILED, APPLIED],
    );

    expect(migrationStatusSchema.parse(report.response)).toEqual({
      status: 'problem',
      pending: [PENDING],
      migrations: [
        { name: APPLIED.name, state: 'applied', appliedAt: FINISHED_AT.toISOString() },
        { name: PENDING, state: 'pending', appliedAt: null },
        { name: FAILED.name, state: 'failed', appliedAt: null },
        { name: ROLLED_BACK.name, state: 'rolled_back', appliedAt: null },
        { name: DB_ONLY.name, state: 'database_only', appliedAt: FINISHED_AT.toISOString() },
      ],
    });
    expect([...report.failureLogs]).toEqual([[FAILED.name, FAILED.logs]]);
  });

  it('reports an empty database as pending', () => {
    expect(compareMigrations([PENDING], []).response).toEqual({
      status: 'pending',
      pending: [PENDING],
      migrations: [{ name: PENDING, state: 'pending', appliedAt: null }],
    });
  });

  it('uses the active attempt when a migration was retried after rollback', () => {
    const report = compareMigrations(
      [APPLIED.name],
      [{ ...ROLLED_BACK, name: APPLIED.name }, APPLIED],
    );
    expect(report.response).toEqual({
      status: 'up_to_date',
      pending: [],
      migrations: [{ name: APPLIED.name, state: 'applied', appliedAt: FINISHED_AT.toISOString() }],
    });
  });
});
