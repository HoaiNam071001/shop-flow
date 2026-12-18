import { useEffect, useRef } from 'react';

/** Calls `onOnline` when the browser reports that the network is back. */
export function useOnline(onOnline: () => void): void {
  const latest = useRef(onOnline);
  useEffect(() => {
    latest.current = onOnline;
  });
  useEffect(() => {
    function handle(): void {
      latest.current();
    }
    window.addEventListener('online', handle);
    return () => {
      window.removeEventListener('online', handle);
    };
  }, []);
}
