import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

import { z } from 'zod';

import { MIGRATION_TEXT } from './migration-status.constants';

// Both src/modules/dev-tools and dist/modules/dev-tools have the same depth.
const MIGRATIONS_RELATIVE_PATH = '../../../prisma/migrations';
const MISSING_PATH_CODES = ['ENOENT', 'ENOTDIR'];
const fileErrorSchema = z.object({ code: z.string() });

type MigrationDirectoryResult = { names: string[] } | { message: string };

export function resolveMigrationDirectory(runtimeDirectory = __dirname): string {
  return resolve(runtimeDirectory, MIGRATIONS_RELATIVE_PATH);
}

function directoryErrorMessage(error: unknown): string {
  const parsed = fileErrorSchema.safeParse(error);
  if (parsed.success && MISSING_PATH_CODES.includes(parsed.data.code)) {
    return MIGRATION_TEXT.missingDirectory;
  }
  return MIGRATION_TEXT.unreadableDirectory;
}

export async function readMigrationDirectory(
  directory = resolveMigrationDirectory(),
): Promise<MigrationDirectoryResult> {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    return { names: entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name) };
  } catch (error) {
    return { message: directoryErrorMessage(error) };
  }
}
