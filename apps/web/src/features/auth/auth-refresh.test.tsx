import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  REFRESH_LEAD_SECONDS,
  REFRESH_RETRY_BASE_MS,
  REFRESH_TOKEN_STORAGE_KEY,
} from './auth.constants';
import { REFRESH_OK, USER, renderGate, stubApi, type Call } from './testing/auth-test-kit';

const ACCESS_TTL_MS = 900_000;
const REFRESH_ROUTE = 'POST /api/v1/auth/refresh';
const ME_ROUTE = 'GET /api/v1/auth/me';

const rejected = (): Response =>
  Response.json({ error: { code: 'AUTH_TOKEN_REVOKED', message: 'x' } }, { status: 401 });

/** Moves the fake clock and lets React apply the state updates the timers cause. */
async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function refreshCount(calls: Call[]): number {
  return calls.filter((call) => call.route === REFRESH_ROUTE).length;
}

/** Signs in through the stored-token restore path, then leaves the clock just after it. */
async function startSignedIn(handlers: { refresh: () => Response | Error }): Promise<Call[]> {
  localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
  const calls = stubApi({
    [REFRESH_ROUTE]: handlers.refresh,
    [ME_ROUTE]: () => Response.json(USER),
  });
  renderGate();
  await advance(0);
  expect(screen.getByText('Protected area')).toBeInTheDocument();
  return calls;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('renewing the access token before it expires', () => {
  it('when the lead time passes then the token is renewed and the user stays signed in', async () => {
    const calls = await startSignedIn({ refresh: () => Response.json(REFRESH_OK) });
    expect(refreshCount(calls)).toBe(1);

    await advance(ACCESS_TTL_MS - REFRESH_LEAD_SECONDS * 1000 + 1);

    expect(refreshCount(calls)).toBe(2);
    expect(screen.getByText('Protected area')).toBeInTheDocument();
  });

  it('when the network fails then the user stays signed in and the renewal is retried', async () => {
    let failing = false;
    const calls = await startSignedIn({
      refresh: () => (failing ? new TypeError('offline') : Response.json(REFRESH_OK)),
    });
    failing = true;

    await advance(ACCESS_TTL_MS - REFRESH_LEAD_SECONDS * 1000 + 1);
    expect(refreshCount(calls)).toBe(2);
    expect(screen.getByText('Protected area')).toBeInTheDocument();

    failing = false;
    await advance(REFRESH_RETRY_BASE_MS);

    expect(refreshCount(calls)).toBe(3);
    expect(screen.getByText('Protected area')).toBeInTheDocument();
  });

  it('when the API rejects the refresh token then the user is signed out and the cache is cleared', async () => {
    let revoked = false;
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, 'stored-1');
    stubApi({
      [REFRESH_ROUTE]: () => (revoked ? rejected() : Response.json(REFRESH_OK)),
      [ME_ROUTE]: () => Response.json(USER),
    });
    const client = renderGate();
    await advance(0);
    client.setQueryData(['orders'], ['previous user data']);
    revoked = true;

    await advance(ACCESS_TTL_MS - REFRESH_LEAD_SECONDS * 1000 + 1);

    expect(screen.getByRole('heading', { name: 'Đăng nhập ShopFlow' })).toBeInTheDocument();
    expect(localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
    expect(client.getQueryData(['orders'])).toBeUndefined();
  });
});
