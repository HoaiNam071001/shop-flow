import { useEffect, useRef, useState } from 'react';

const SECOND_MS = 1000;

/**
 * Counts down from `seconds` once a second, calls `onZero` at zero and starts again. Used to
 * retry a lost connection on a fixed schedule. Mount it fresh to restart the count.
 */
export function useCountdown(seconds: number, onZero: () => void): number {
  const [left, setLeft] = useState(seconds);
  const latest = useRef(onZero);
  useEffect(() => {
    latest.current = onZero;
  });
  useEffect(() => {
    let remaining = seconds;
    const timer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = seconds;
        latest.current();
      }
      setLeft(remaining);
    }, SECOND_MS);
    return () => {
      clearInterval(timer);
    };
  }, [seconds]);
  return left;
}
