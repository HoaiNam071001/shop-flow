import {
  ERROR_CODES,
  staffConflictSchema,
  staffPageSchema,
  staffSchema,
  type CreateStaff,
  type ResetPassword,
  type Staff,
  type StaffConflict,
  type StaffStatusFilter,
  type UpdateStaff,
} from '@shopflow/contracts';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { ApiRequestError, patchJson, postEmpty, postJson } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';
import { pages } from '@/lib/pages';

export const STAFF_PATH = API_PREFIX + '/staff';
const staffPath = (id: string): string => `${STAFF_PATH}/${id}`;

export type Caller = { token: string; userId: string };
export type StaffFilter = { status: StaffStatusFilter; branchId: string; q: string };

/** A40 list, filtered on the server. The last list stays on screen while typing. */
export function useStaffList(
  { token, userId }: Caller,
  filter: StaffFilter,
): UseQueryResult<Staff[]> {
  const { status, branchId, q } = filter;
  return useQuery({
    queryKey: [STAFF_PATH, userId, status, branchId, q],
    queryFn: ({ signal }) =>
      pages(
        STAFF_PATH,
        staffPageSchema,
        { token, signal },
        {
          status,
          ...(branchId ? { branchId } : {}),
          ...(q ? { q } : {}),
        },
      ),
    placeholderData: keepPreviousData,
  });
}

export type StaffWrite =
  | { kind: 'create'; input: CreateStaff }
  | { kind: 'update'; id: string; input: UpdateStaff }
  | { kind: 'lock' | 'unlock'; id: string }
  | { kind: 'reset'; id: string; input: ResetPassword };

async function send(token: string, write: StaffWrite): Promise<Staff | undefined> {
  switch (write.kind) {
    case 'create':
      return postJson(STAFF_PATH, staffSchema, { token, body: write.input });
    case 'update':
      return patchJson(staffPath(write.id), staffSchema, { token, body: write.input });
    case 'lock':
    case 'unlock':
      return postJson(`${staffPath(write.id)}/${write.kind}`, staffSchema, { token });
    case 'reset':
      await postEmpty(`${staffPath(write.id)}/reset-password`, { token, body: write.input });
      return undefined;
    default: {
      const unknown: never = write;
      return unknown;
    }
  }
}

/** Every staff write. On success the list reloads. */
export function useStaffWrite(
  token: string,
): UseMutationResult<Staff | undefined, Error, StaffWrite> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (write: StaffWrite) => send(token, write),
    onSuccess: () => client.invalidateQueries({ queryKey: [STAFF_PATH] }),
  });
}

/** What a CONFLICT answer says to fix, or undefined for any other failure. */
export function staffConflictOf(error: unknown): StaffConflict | undefined {
  if (!(error instanceof ApiRequestError) || error.code !== ERROR_CODES.CONFLICT) {
    return undefined;
  }
  const parsed = staffConflictSchema.safeParse(error.details);
  return parsed.success ? parsed.data : undefined;
}
