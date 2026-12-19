import { ROLE_NAME_MAX_LENGTH } from '@shopflow/contracts';
import { z } from 'zod';

/** The role dialog. `copyFrom` is a role id, or empty for an empty role. */
export const roleFormSchema = z.object({
  name: z.string().trim().min(1).max(ROLE_NAME_MAX_LENGTH),
  copyFrom: z.string(),
});

export type RoleForm = z.infer<typeof roleFormSchema>;
