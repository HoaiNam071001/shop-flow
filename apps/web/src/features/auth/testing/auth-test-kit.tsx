import { type AuthUser, type LoginResponse, type RefreshResponse } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { vi } from 'vitest';

import { AuthGate } from '@/features/auth/AuthGate';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { UserMenu } from '@/features/auth/UserMenu';

export const USER: AuthUser = {
  id: '0198a000-0000-7000-8000-0000000000c1',
  organizationId: '0198a000-0000-7000-8000-000000000001',
  email: 'owner@example.com',
  displayName: 'An Nguyen',
  grants: [{ roleKey: 'owner', branchId: null, permissions: [] }],
};

export const LOGIN_OK: LoginResponse = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  expiresIn: 900,
  user: USER,
};

export const REFRESH_OK: RefreshResponse = {
  accessToken: 'access-2',
  refreshToken: 'stored-2',
  expiresIn: 900,
};

export const ERROR_INVALID_CREDENTIALS = {
  error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Invalid email or password' },
};

export type Call = { route: string; authorization: string | null; body: unknown };
export type Routes = Record<string, () => Response | Error>;

/** Fakes the network (the one external boundary) and records what the app sent. */
export function stubApi(routes: Routes): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const route = `${init?.method ?? 'GET'} ${new URL(url).pathname}`;
      const headers = new Headers(init?.headers);
      const rawBody = typeof init?.body === 'string' ? init.body : undefined;
      calls.push({
        route,
        authorization: headers.get('authorization'),
        body: rawBody === undefined ? undefined : (JSON.parse(rawBody) as unknown),
      });
      const result = routes[route]?.() ?? new Response(null, { status: 404 });
      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    }),
  );
  return calls;
}

/** Renders the app behind the auth gate. Returns the query client so tests can inspect its cache. */
export function renderGate(options: { strict?: boolean } = {}): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  const tree: ReactNode = (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <AuthGate>
          <UserMenu />
          <p>Protected area</p>
        </AuthGate>
      </AuthProvider>
    </QueryClientProvider>
  );
  render(options.strict === true ? <StrictMode>{tree}</StrictMode> : tree);
  return client;
}
