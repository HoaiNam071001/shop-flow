import {
  authUserSchema,
  loginResponseSchema,
  refreshResponseSchema,
  type AuthUser,
  type LoginRequest,
  type LoginResponse,
  type RefreshResponse,
} from '@shopflow/contracts';

import { getJson, postEmpty, postJson } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';

const AUTH_PATH = `${API_PREFIX}/auth`;

export function login(body: LoginRequest): Promise<LoginResponse> {
  return postJson(`${AUTH_PATH}/login`, loginResponseSchema, { body });
}

export function refresh(refreshToken: string): Promise<RefreshResponse> {
  return postJson(`${AUTH_PATH}/refresh`, refreshResponseSchema, { body: { refreshToken } });
}

export function fetchMe(token: string): Promise<AuthUser> {
  return getJson(`${AUTH_PATH}/me`, authUserSchema, { token });
}

export function logout(refreshToken: string): Promise<void> {
  return postEmpty(`${AUTH_PATH}/logout`, { body: { refreshToken } });
}
