import { PERMISSIONS, type AuthUser } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import { vi } from 'vitest';

import { AuthProvider, type AuthState } from '@/features/auth';
import {
  CATEGORIES_PATH,
  MODIFIER_GROUPS_PATH,
  PRODUCTS_PATH,
  PRODUCT_TYPES_PATH,
} from '@/lib/catalog-api';

import { App } from './App';
const ACCESS_EXPIRY_MS = 900_000;
const ORG = '0198a000-0000-7000-8000-000000000001';
export const CENTER = { id: '0198a000-0000-7000-8000-0000000000b1', name: 'CN Trung tâm' };
export const DISTRICT = { id: '0198a000-0000-7000-8000-0000000000b2', name: 'CN Quận 7' };
export const WORKSPACE_KEY = 'shopflow.workspace';

type Grant = AuthUser['grants'][number];

export function userWith(...grants: Grant[]): AuthUser {
  return {
    id: '0198a000-0000-7000-8000-0000000000c1',
    organizationId: ORG,
    email: 'owner@example.com',
    displayName: 'An Nguyen',
    grants,
  };
}

const OWNER = userWith({
  roleKey: 'owner',
  branchId: null,
  permissions: [PERMISSIONS.TABLE_VIEW, PERMISSIONS.CATALOG_MANAGE, PERMISSIONS.MENU_VIEW],
});

function branch({ id, name }: { id: string; name: string }) {
  return { id, name, code: name, timezone: 'Asia/Ho_Chi_Minh', pricesIncludeTax: true };
}

type Api = { branches?: (typeof CENTER)[]; healthy?: boolean };

export function stubApi({ branches = [CENTER, DISTRICT], healthy = true }: Api = {}): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const path = new URL(url).pathname;
      if (path === '/health') {
        return healthy
          ? Promise.resolve(Response.json({ status: 'ok' }))
          : Promise.reject(new TypeError('Failed to fetch'));
      }
      if (path === '/api/v1/branches') {
        return Promise.resolve(Response.json({ items: branches.map(branch), nextCursor: null }));
      }
      if (path === `/api/v1/branches/${CENTER.id}/floor-plan`) {
        return Promise.resolve(Response.json({ version: 0, zones: [], unassigned: [] }));
      }
      if ([MODIFIER_GROUPS_PATH, PRODUCTS_PATH, PRODUCT_TYPES_PATH].includes(path)) {
        return Promise.resolve(Response.json({ items: [], nextCursor: null }));
      }
      const reply =
        path === CATEGORIES_PATH ? Response.json([]) : new Response(null, { status: 404 });
      return Promise.resolve(reply);
    }),
  );
}

export function renderApp({
  user = OWNER,
  route = '#/',
}: { user?: AuthUser; route?: string } = {}): RenderResult {
  window.location.hash = route;
  const state: AuthState = {
    status: 'authenticated',
    session: { accessToken: 'access-token', expiresAt: Date.now() + ACCESS_EXPIRY_MS, user },
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider initialState={state}>
        <App />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

export function rememberChoice(branchId: string, space: 'pos' | 'admin', user = OWNER): void {
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify({ userId: user.id, branchId, space }));
}
