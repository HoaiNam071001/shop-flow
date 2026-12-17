import { type LoginRequest, type LoginResponse } from '@shopflow/contracts';
import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { login } from './auth-api';
import { useAuth } from './use-auth';

/** Submit state for the login form: `isPending` disables the button, so there is no double submit. */
export function useLogin(): UseMutationResult<LoginResponse, Error, LoginRequest> {
  const { signIn } = useAuth();
  return useMutation({ mutationFn: login, onSuccess: signIn });
}
