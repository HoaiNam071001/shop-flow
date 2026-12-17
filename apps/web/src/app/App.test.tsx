import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider, type AuthState } from '@/features/auth';

import { App } from './App';

const SIGNED_IN: AuthState = {
  status: 'authenticated',
  session: {
    accessToken: 'access-token',
    expiresAt: Date.now() + 15 * 60 * 1000,
    user: {
      id: '0198a000-0000-7000-8000-0000000000c1',
      organizationId: '0198a000-0000-7000-8000-000000000001',
      email: 'owner@example.com',
      displayName: 'An Nguyen',
      grants: [{ roleKey: 'owner', branchId: null }],
    },
  },
};

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider initialState={SIGNED_IN}>
        <App />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

function mockFetch(response: Response | Error) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response))),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('App', () => {
  it('shows the API as connected when /health answers ok', async () => {
    mockFetch(Response.json({ status: 'ok' }));
    renderApp();
    expect(await screen.findByText('Đang kết nối')).toBeInTheDocument();
  });

  it('shows the API as disconnected when /health fails', async () => {
    mockFetch(new TypeError('Failed to fetch'));
    renderApp();
    expect(await screen.findByText('Mất kết nối')).toBeInTheDocument();
  });

  it('switches between light and dark themes', async () => {
    mockFetch(Response.json({ status: 'ok' }));
    renderApp();
    await userEvent.click(screen.getByRole('button', { name: 'Giao diện tối' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Giao diện sáng' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
