import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from './App';

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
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
