import { z } from 'zod';

export const SEED_OWNER_PASSWORD_MIN_LENGTH = 12;
export const SEED_OWNER_PASSWORD_MAX_LENGTH = 128;

const seedEnvSchema = z.object({
  SEED_OWNER_EMAIL: z.string().email(),
  /** No default on purpose: a known default password in a seed becomes a production backdoor. */
  SEED_OWNER_PASSWORD: z
    .string()
    .min(SEED_OWNER_PASSWORD_MIN_LENGTH)
    .max(SEED_OWNER_PASSWORD_MAX_LENGTH),
  SEED_OWNER_NAME: z.string().min(1).default('Owner'),
  SEED_ORGANIZATION_NAME: z.string().min(1).default('ShopFlow'),
  SEED_BRANCH_CODE: z.string().min(1).default('MAIN'),
  SEED_BRANCH_NAME: z.string().min(1).default('Main branch'),
});

export type SeedEnv = z.infer<typeof seedEnvSchema>;

/** Validates the seed variables. Lists every problem at once instead of stopping at the first. */
export function loadSeedEnv(source: Record<string, string | undefined>): SeedEnv {
  const result = seedEnvSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid seed environment: ${issues.join('; ')}`);
  }
  return result.data;
}

/** The seed variables from the process environment. Only the seed command calls this. */
export function getSeedEnv(): SeedEnv {
  return loadSeedEnv(process.env);
}
