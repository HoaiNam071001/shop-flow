import { type HealthResponse, healthResponseSchema } from '@shopflow/contracts';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { getJson } from '@/lib/api-client';

const HEALTH_POLL_MS = 30_000;

export function useHealth(): UseQueryResult<HealthResponse> {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getJson('/health', healthResponseSchema, { signal }),
    refetchInterval: HEALTH_POLL_MS,
    retry: false,
  });
}
