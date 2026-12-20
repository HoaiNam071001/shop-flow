export type MigrationAttempt = {
  name: string;
  finishedAt: Date | null;
  rolledBackAt: Date | null;
  logs: string | null;
};

export abstract class MigrationStore {
  /** Ordered from oldest to newest attempt. An uninitialized database returns an empty list. */
  abstract listAttempts(): Promise<MigrationAttempt[]>;
}
