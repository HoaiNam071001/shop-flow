import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REFRESH_TOKEN_STORAGE_KEY } from './auth.constants';
import {
  ERROR_INVALID_CREDENTIALS,
  LOGIN_OK,
  REFRESH_OK,
  USER,
  renderGate,
  stubApi,
  type Routes,
} from './testing/auth-test-kit';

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
  it('when the user presses Hiện then the password is shown as text', async () => {
    stubApi({});
    renderGate();

    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));

    expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hiện mật khẩu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('when there were too many attempts then a warning asks the user to wait', async () => {
    stubApi({
      'POST /api/v1/auth/login': () =>
        Response.json({ error: { code: 'RATE_LIMITED', message: 'x' } }, { status: 429 }),
    });
    renderGate();

    await signIn('owner@example.com', 'any-password-1');

    expect(await screen.findByRole('status')).toHaveTextContent('Bạn thử quá nhiều lần');
  });

  it('when nobody is signed in then the login form shows instead of the app', () => {
    stubApi({});
    renderGate();

    expect(screen.getByRole('heading', { name: 'Đăng nhập ShopFlow' })).toBeInTheDocument();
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

    expect(await screen.findByRole('heading', { name: 'Đăng nhập ShopFlow' })).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('when the server is out of reach then the offline page shows and a retry restores the session', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    let reachable = false;
    stubApi({
      'POST /api/v1/auth/refresh': () =>
        reachable ? Response.json(REFRESH_OK) : new TypeError('Failed to fetch'),
      'GET /api/v1/auth/me': () => Response.json(USER),
    });
    renderGate();

    expect(await screen.findByRole('heading', { name: 'Mất kết nối' })).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('Tự động thử lại sau 10 giây');
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBe('stored-1');

    reachable = true;
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByText('Protected area')).toBeInTheDocument();
  });

  it('when restoring fails for a reason other than the network then the user signs in again', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    stubApi({
      'POST /api/v1/auth/refresh': () =>
        Response.json({ error: { code: 'FORBIDDEN', message: 'x' } }, { status: 403 }),
    });
    renderGate();

    expect(await screen.findByRole('heading', { name: 'Đăng nhập ShopFlow' })).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('when the server stays out of reach then the user can give up and sign in again', async () => {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    stubApi({ 'POST /api/v1/auth/refresh': () => new TypeError('Failed to fetch') });
    renderGate();

    await userEvent.click(await screen.findByRole('button', { name: 'Đăng nhập lại' }));

    expect(await screen.findByRole('heading', { name: 'Đăng nhập ShopFlow' })).toBeInTheDocument();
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

    expect(await screen.findByRole('heading', { name: 'Đăng nhập ShopFlow' })).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
    await waitFor(() => {
      expect(calls.find((call) => call.route === 'POST /api/v1/auth/logout')?.body).toEqual({
        refreshToken: 'stored-2',
      });
    });
  });
});
