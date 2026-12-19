import { rolePageSchema, type Role } from '@shopflow/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { API_PREFIX } from '@/lib/api-constants';
import { pages } from '@/lib/pages';

export const ROLES_PATH = API_PREFIX + '/roles';

type Caller = { token: string; userId: string };

/** Every role of the organization. A40 offers them in its picker and A41 shows them as columns. */
export function useRoles({ token, userId }: Caller): UseQueryResult<Role[]> {
  return useQuery({
    queryKey: [ROLES_PATH, userId],
    queryFn: ({ signal }) => pages(ROLES_PATH, rolePageSchema, { token, signal }),
  });
}
