import { PrismaClient } from '@prisma/client';

import { getSeedEnv } from '@/config/env.seed';
import { PasswordService } from '@/modules/auth/password.service';

import { seedDatabase } from './seed';

/** CLI entry: `pnpm db:seed`. Reads SEED_* variables, hashes the password, then seeds. */
async function main(): Promise<void> {
  const env = getSeedEnv();
  const db = new PrismaClient();
  try {
    const result = await seedDatabase(db, {
      organizationName: env.SEED_ORGANIZATION_NAME,
      branchCode: env.SEED_BRANCH_CODE,
      branchName: env.SEED_BRANCH_NAME,
      ownerEmail: env.SEED_OWNER_EMAIL,
      ownerName: env.SEED_OWNER_NAME,
      ownerPasswordHash: await new PasswordService().hash(env.SEED_OWNER_PASSWORD),
    });
    const owner = result.ownerCreated ? 'created' : 'already existed';
    process.stdout.write(`Seed done. Owner account ${owner}.\n`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Seed failed: ${error instanceof Error ? error.message : 'unknown error'}\n`,
  );
  process.exitCode = 1;
});
