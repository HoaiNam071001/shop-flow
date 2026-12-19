import {
  ERROR_CODES,
  roleConflictSchema,
  roleSchema,
  type CreateRole,
  type Role,
  type RoleConflict,
  type UpdateRole,
} from '@shopflow/contracts';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

import { ApiRequestError, patchJson, postJson, writeEmpty } from '@/lib/api-client';
import { ROLES_PATH } from '@/lib/roles';

export type Caller = { token: string; userId: string };

export type RoleWrite =
  | { kind: 'create'; input: CreateRole }
  | { kind: 'update'; id: string; input: UpdateRole }
  | { kind: 'remove'; id: string };

async function send(token: string, write: RoleWrite): Promise<Role | undefined> {
  switch (write.kind) {
    case 'create':
      return postJson(ROLES_PATH, roleSchema, { token, body: write.input });
    case 'update':
      return patchJson(`${ROLES_PATH}/${write.id}`, roleSchema, { token, body: write.input });
    case 'remove':
      await writeEmpty(`${ROLES_PATH}/${write.id}`, { token, method: 'DELETE' });
      return undefined;
    default: {
      const unknown: never = write;
      return unknown;
    }
  }
}

/** Every role write. On success the role list reloads. */
export function useRoleWrite(token: string): UseMutationResult<Role | undefined, Error, RoleWrite> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (write: RoleWrite) => send(token, write),
    onSuccess: () => client.invalidateQueries({ queryKey: [ROLES_PATH] }),
  });
}

/** What a CONFLICT answer says to fix, or undefined for any other failure. */
export function roleConflictOf(error: unknown): RoleConflict | undefined {
  if (!(error instanceof ApiRequestError) || error.code !== ERROR_CODES.CONFLICT) {
    return undefined;
  }
  const parsed = roleConflictSchema.safeParse(error.details);
  return parsed.success ? parsed.data : undefined;
}
