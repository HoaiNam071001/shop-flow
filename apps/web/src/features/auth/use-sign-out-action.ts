import { useMutation } from '@tanstack/react-query';

import { useAuth } from './use-auth';

/**
 * A sign-out for click handlers. The device forgets the session at once; the API revocation runs
 * as a mutation, so a failure lands in mutation state instead of an unhandled rejection.
 */
export function useSignOutAction(): () => void {
  const { signOut } = useAuth();
  const { mutate } = useMutation({ mutationFn: signOut });
  return () => {
    mutate();
  };
}
