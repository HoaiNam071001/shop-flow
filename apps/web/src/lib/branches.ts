import { branchPageSchema, type Branch } from '@shopflow/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { API_PREFIX } from '@/lib/api-constants';
import { pages } from '@/lib/pages';

export const BRANCHES_PATH = API_PREFIX + '/branches';

type Caller = { token: string; userId: string };

/** The branches the signed-in user's grants reach. One cache entry per user. */
export function useBranches(
  { token, userId }: Caller,
  { refetchOnMount }: { refetchOnMount?: boolean } = {},
): UseQueryResult<Branch[]> {
  return useQuery({
    queryKey: [BRANCHES_PATH, userId],
    queryFn: ({ signal }) => pages(BRANCHES_PATH, branchPageSchema, { token, signal }),
    refetchOnMount,
  });
}
