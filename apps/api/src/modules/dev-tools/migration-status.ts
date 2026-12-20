import { MIGRATION_STATE, MIGRATION_STATUS } from './migration-status.constants';
import {
  type Migration,
  type MigrationReport,
  type MigrationStatusResponse,
} from './migration-status.schema';
import { type MigrationAttempt } from './migration-store';

function latestAttempts(attempts: readonly MigrationAttempt[]): Map<string, MigrationAttempt> {
  const latest = new Map<string, MigrationAttempt>();
  for (const attempt of attempts) {
    const previousActive = latest.get(attempt.name)?.rolledBackAt === null;
    // A rolled-back retry cannot supersede an attempt that is still active.
    if (!previousActive || attempt.rolledBackAt === null) {
      latest.set(attempt.name, attempt);
    }
  }
  return latest;
}

function migrationState(
  inCode: boolean,
  attempt: MigrationAttempt | undefined,
): Migration['state'] {
  if (!inCode) {
    return MIGRATION_STATE.databaseOnly;
  }
  if (attempt === undefined) {
    return MIGRATION_STATE.pending;
  }
  if (attempt.rolledBackAt !== null) {
    return MIGRATION_STATE.rolledBack;
  }
  return attempt.finishedAt === null ? MIGRATION_STATE.failed : MIGRATION_STATE.applied;
}

function summarize(migrations: Migration[]): MigrationStatusResponse {
  const pending = migrations
    .filter(({ state }) => state === MIGRATION_STATE.pending)
    .map(({ name }) => name);
  const hasProblem = migrations.some(
    ({ state }) => state !== MIGRATION_STATE.applied && state !== MIGRATION_STATE.pending,
  );
  if (hasProblem) {
    return { status: MIGRATION_STATUS.problem, pending, migrations };
  }
  return {
    status: pending.length > 0 ? MIGRATION_STATUS.pending : MIGRATION_STATUS.upToDate,
    pending,
    migrations,
  };
}

export function compareMigrations(
  codeNames: readonly string[],
  attempts: readonly MigrationAttempt[],
): MigrationReport {
  const inCode = new Set(codeNames);
  const latest = latestAttempts(attempts);
  const names = [...new Set([...inCode, ...latest.keys()])].sort();
  const failureLogs = new Map<string, string>();
  const migrations = names.map((name): Migration => {
    const attempt = latest.get(name);
    const state = migrationState(inCode.has(name), attempt);
    if (state === MIGRATION_STATE.failed && attempt?.logs) {
      failureLogs.set(name, attempt.logs);
    }
    const appliedAt =
      attempt?.rolledBackAt === null ? attempt.finishedAt?.toISOString() : undefined;
    return { name, state, appliedAt: appliedAt ?? null };
  });
  return { response: summarize(migrations), failureLogs };
}
