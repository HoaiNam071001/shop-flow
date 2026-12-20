import { Injectable } from '@nestjs/common';

import { readMigrationDirectory } from './migration-directory';
import { compareMigrations } from './migration-status';
import { MIGRATION_STATUS, MIGRATION_TEXT } from './migration-status.constants';
import { type MigrationReport } from './migration-status.schema';
import { MigrationStore } from './migration-store';

function unavailable(message: string): MigrationReport {
  return {
    response: { status: MIGRATION_STATUS.problem, pending: [], migrations: [], message },
    failureLogs: new Map(),
  };
}

@Injectable()
export class MigrationStatusService {
  constructor(private readonly store: MigrationStore) {}

  async status(): Promise<MigrationReport> {
    const directory = await readMigrationDirectory();
    if ('message' in directory) {
      return unavailable(directory.message);
    }
    try {
      return compareMigrations(directory.names, await this.store.listAttempts());
    } catch {
      return unavailable(MIGRATION_TEXT.databaseUnavailable);
    }
  }
}
