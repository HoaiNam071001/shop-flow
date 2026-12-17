import { fireEvent, render, screen } from '@testing-library/react';
import { it, expect, vi } from 'vitest';

import { SearchField } from './SearchField';
it('SearchField debounces queries and aborts stale searches', () => {
  const search = vi.fn<(value: string, signal: AbortSignal) => void>();
  vi.useFakeTimers();
  try {
    render(<SearchField label="Find" onSearch={search} debounceMs={10} />);
    const input = screen.getByRole('searchbox', { name: 'Find' });
    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.change(input, { target: { value: 'ab' } });
    expect(search).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10);
    expect(search).toHaveBeenCalledExactlyOnceWith('ab', expect.any(AbortSignal));
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(search.mock.calls[0]?.[1].aborted).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});
