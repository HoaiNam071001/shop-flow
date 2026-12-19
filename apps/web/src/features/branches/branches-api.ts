import {
  branchConflictSchema,
  branchDetailPageSchema,
  branchDetailSchema,
  ERROR_CODES,
  type BranchConflict,
  type BranchDetail,
  type BranchStatusFilter,
  type CreateBranch,
  type UpdateBranch,
} from '@shopflow/contracts';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { ApiRequestError, patchJson, postJson } from '@/lib/api-client';
import { BRANCHES_PATH } from '@/lib/branches';
import { pages } from '@/lib/pages';

const MANAGE_PATH = `${BRANCHES_PATH}/manage`;
const branchPath = (id: string): string => `${BRANCHES_PATH}/${id}`;

export type Caller = { token: string; userId: string };
export type BranchFilter = { status: BranchStatusFilter; q: string };

/** A50 list for the caller, filtered on the server. The last list stays on screen while typing. */
export function useBranchAdminList(
  { token, userId }: Caller,
  { status, q }: BranchFilter,
): UseQueryResult<BranchDetail[]> {
  return useQuery({
    queryKey: [MANAGE_PATH, userId, status, q],
    queryFn: ({ signal }) =>
      pages(MANAGE_PATH, branchDetailPageSchema, { token, signal }, q ? { status, q } : { status }),
    placeholderData: keepPreviousData,
  });
}

export type BranchWrite =
  | { kind: 'create'; input: CreateBranch }
  | { kind: 'update'; id: string; input: UpdateBranch }
  | { kind: 'deactivate' | 'activate'; id: string };

function send(token: string, write: BranchWrite): Promise<BranchDetail> {
  switch (write.kind) {
    case 'create':
      return postJson(BRANCHES_PATH, branchDetailSchema, { token, body: write.input });
    case 'update':
      return patchJson(branchPath(write.id), branchDetailSchema, { token, body: write.input });
    case 'deactivate':
    case 'activate':
      return postJson(`${branchPath(write.id)}/${write.kind}`, branchDetailSchema, { token });
    default: {
      const unknown: never = write;
      return unknown;
    }
  }
}

/** Every branch write. On success both A50 and the branch picker reload. */
export function useBranchWrite(token: string): UseMutationResult<BranchDetail, Error, BranchWrite> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (write: BranchWrite) => send(token, write),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: [BRANCHES_PATH] });
      await client.invalidateQueries({ queryKey: [MANAGE_PATH] });
    },
  });
}

/** What a CONFLICT answer says to fix, or undefined for any other failure. */
export function branchConflictOf(error: unknown): BranchConflict | undefined {
  if (!(error instanceof ApiRequestError) || error.code !== ERROR_CODES.CONFLICT) {
    return undefined;
  }
  const parsed = branchConflictSchema.safeParse(error.details);
  return parsed.success ? parsed.data : undefined;
}
