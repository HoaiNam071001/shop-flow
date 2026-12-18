import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { useCountdown } from './use-countdown';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it('when the count reaches zero then it calls back and starts again', () => {
  const onZero = vi.fn();
  const { result } = renderHook(() => useCountdown(3, onZero));

  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(result.current).toBe(1);
  expect(onZero).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(1000);
  });
  expect(onZero).toHaveBeenCalledTimes(1);
  expect(result.current).toBe(3);
});
