import { type LoginResponse, type RefreshResponse } from '@shopflow/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthGate } from './AuthGate';
import { AuthProvider } from './AuthProvider';
import { UserMenu } from './UserMenu';
import { REFRESH_TOKEN_STORAGE_KEY } from './auth.constants';

const USER = {
  id: '0198a000-0000-7000-8000-0000000000c1',
  organizationId: '0198a000-0000-7000-8000-000000000001',
  email: 'owner@example.com',
  displayName: 'An Nguyen',
  grants: [{ roleKey: 'owner', branchId: null }],
};

const LOGIN_OK: LoginResponse = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  expiresIn: 900,
  user: USER,
};

const REFRESH_OK: RefreshResponse = {
  accessToken: 'access-2',
  refreshToken: 'stored-2',
  expiresIn: 900,
};

const ERROR_INVALID_CREDENTIALS = {
  error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'Invalid email or password' },
};

type Call = { route: string; authorization: string | null; body: unknown };
type Routes = Record<string, () => Response | Error>;

/** Fakes the network (the one external boundary) and records what the app sent. */
function stubApi(routes: Routes): Call[] {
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

function renderGate(options: { strict?: boolean } = {}): void {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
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
}

async function signIn(email: string, password: string): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Mật khẩu'), password);
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('signing in', () => {
  it('when nobody is signed in then the login form shows instead of the app', () => {
    stubApi({});
    renderGate();

    expect(screen.getByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.queryByText('Protected area')).not.toBeInTheDocument();
  });

  it('when the credentials are right then the app shows and the refresh token is kept', async () => {
    const calls = stubApi({ 'POST /api/v1/auth/login': () => Response.json(LOGIN_OK) });
    renderGate();

    await signIn('owner@example.com', 'correct-horse-battery');

    expect(await screen.findByText('Protected area')).toBeInTheDocument();
    expect(screen.getByText('An Nguyen')).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBe('refresh-1');
    expect(calls[0]?.body).toEqual({
      email: 'owner@example.com',
      password: 'correct-horse-battery',
    });
  });

  it('when the credentials are wrong then an alert explains and the app stays hidden', async () => {
    stubApi({
      'POST /api/v1/auth/login': () => Response.json(ERROR_INVALID_CREDENTIALS, { status: 401 }),
    });
    renderGate();

    await signIn('owner@example.com', 'wrong-password-1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng');
    expect(screen.queryByText('Protected area')).not.toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('when the server cannot be reached then the alert says so', async () => {
    stubApi({ 'POST /api/v1/auth/login': () => new TypeError('Failed to fetch') });
    renderGate();

    await signIn('owner@example.com', 'correct-horse-battery');

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ');
  });

  it('when the email is not valid then the field shows an error and nothing is sent', async () => {
    const calls = stubApi({});
    renderGate();

    await signIn('not-an-email', 'correct-horse-battery');

    expect(await screen.findByText('Nhập một địa chỉ email hợp lệ')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });
});

describe('restoring a session after a reload', () => {
  const restoreRoutes: Routes = {
    'POST /api/v1/auth/refresh': () => Response.json(REFRESH_OK),
    'GET /api/v1/auth/me': () => Response.json(USER),
  };

  it('when a refresh token is stored then the user is signed in again with a rotated token', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    const calls = stubApi(restoreRoutes);
    renderGate();

    expect(await screen.findByText('Protected area')).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBe('stored-2');
    expect(calls.find((call) => call.route === 'GET /api/v1/auth/me')?.authorization).toBe(
      'Bearer access-2',
    );
  });

  it('when the stored token is rejected then the login form shows and the token is cleared', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    stubApi({
      'POST /api/v1/auth/refresh': () =>
        Response.json({ error: { code: 'AUTH_TOKEN_REVOKED', message: 'x' } }, { status: 401 }),
    });
    renderGate();

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('when React runs effects twice then the single-use token is only spent once', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    const calls = stubApi(restoreRoutes);
    renderGate({ strict: true });

    await screen.findByText('Protected area');

    expect(calls.filter((call) => call.route === 'POST /api/v1/auth/refresh')).toHaveLength(1);
  });
});

describe('signing out', () => {
  it('when the user signs out then the login form shows and the API revokes the session', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    const calls = stubApi({
      'POST /api/v1/auth/refresh': () => Response.json(REFRESH_OK),
      'GET /api/v1/auth/me': () => Response.json(USER),
      'POST /api/v1/auth/logout': () => new Response(null, { status: 204 }),
    });
    renderGate();
    await userEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }));

    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
    await waitFor(() => {
      expect(calls.find((call) => call.route === 'POST /api/v1/auth/logout')?.body).toEqual({
        refreshToken: 'stored-2',
      });
    });
  });
});
