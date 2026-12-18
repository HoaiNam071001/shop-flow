import { type HealthResponse, healthResponseSchema } from '@shopflow/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getJson } from '@/lib/api-client';

const HEALTH_POLL_MS = 30_000;
/** While the server is unreachable, check this often (the C05 retry interval). */
const HEALTH_RETRY_MS = 10_000;

export function useHealth(): UseQueryResult<HealthResponse> {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getJson('/health', healthResponseSchema, { signal }),
    refetchInterval: (query) => (query.state.status === 'error' ? HEALTH_RETRY_MS : HEALTH_POLL_MS),
    retry: false,
  });
}

export type Connection = { lost: boolean; retry: () => void };

/** Whether the server is out of reach, and a way to check again now. */
export function useConnection(): Connection {
  const health = useHealth();
  return {
    lost: health.isError,
    retry: () => {
      void health.refetch();
    },
  };
}
