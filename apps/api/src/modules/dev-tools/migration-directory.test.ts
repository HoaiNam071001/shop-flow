import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { readMigrationDirectory, resolveMigrationDirectory } from './migration-directory';

const API_DIRECTORY = resolve(__dirname, '../../..');
const EXPECTED_DIRECTORY = resolve(API_DIRECTORY, 'prisma/migrations');

describe('migration directory', () => {
  it('resolves the same directory from source and compiled code', () => {
    expect(resolveMigrationDirectory()).toBe(EXPECTED_DIRECTORY);
    expect(resolveMigrationDirectory(resolve(API_DIRECTORY, 'dist/modules/dev-tools'))).toBe(
      EXPECTED_DIRECTORY,
    );
  });

  it('lists only migration directories', async () => {
    const result = await readMigrationDirectory();
    if ('message' in result) {
      throw new Error(result.message);
    }
    expect(result.names).toContain('20261217000000_init');
    expect(result.names).not.toContain('migration_lock.toml');
  });

  it('returns a clear message when the migration directory is missing', async () => {
    await expect(readMigrationDirectory(resolve(EXPECTED_DIRECTORY, 'missing'))).resolves.toEqual({
      message: 'Không tìm thấy thư mục migration trong code',
    });
  });
});
