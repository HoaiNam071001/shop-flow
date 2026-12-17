import { PrismaClient } from '@prisma/client';

import { seedDemoCatalog } from './seed-demo';

/** CLI entry: `pnpm db:seed:demo`. Local development and screenshots only; never in production. */
async function main(): Promise<void> {
  const db = new PrismaClient();
  try {
    const result = await seedDemoCatalog(db);
    process.stdout.write(
      `Demo catalog done: ${String(result.productsCreated)} products created, ` +
        `${String(result.productsSkipped)} already there.\n`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Demo seed failed: ${error instanceof Error ? error.message : 'unknown error'}\n`,
  );
  process.exitCode = 1;
});
