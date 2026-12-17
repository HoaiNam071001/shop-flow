import { realtimeEventSchema, type RealtimeEvent } from '@shopflow/contracts';
import { useEffect, useRef } from 'react';

import { send } from '@/lib/api-client';
import { API_PREFIX } from '@/lib/api-constants';

import { createParser } from './parser';

export const FALLBACK_MS = 60_000;
const INITIAL_MS = 1000,
  MAX_MS = 30_000,
  FACTOR = 2;
type Listener = (event: RealtimeEvent) => void;
function decode(data: string) {
  try {
    return realtimeEventSchema.safeParse(JSON.parse(data)).data;
  } catch {
    return undefined;
  }
}
async function listen(branch: string, token: string, signal: AbortSignal, notify: Listener) {
  const response = await send(API_PREFIX + '/realtime/branches/' + branch, { signal, token });
  const reader = response.body?.getReader();
  if (!reader) {
    return;
  }
  const parser = createParser();
  const decoder = new TextDecoder();
  const cancel = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal.addEventListener('abort', cancel);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done || signal.aborted) {
        return;
      }
      parser(decoder.decode(value, { stream: true })).forEach((data) => {
        const event = decode(data);
        if (event?.branchId === branch) {
          notify(event);
        }
      });
    }
  } finally {
    signal.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}
export function useBranchEvents(
  branchId: string | undefined,
  token: string,
  onEvent: Listener,
): void {
  const callback = useRef(onEvent);
  useEffect(() => {
    callback.current = onEvent;
  }, [onEvent]);
  useEffect(() => {
    if (!branchId) {
      return;
    }
    const controller = new AbortController();
    let delay = INITIAL_MS;
    let timer: ReturnType<typeof setTimeout>;
    const connect = async () => {
      try {
        await listen(branchId, token, controller.signal, (event) => {
          delay = INITIAL_MS;
          callback.current(event);
        });
      } catch {
        if (controller.signal.aborted) {
          return;
        }
      }
      if (!controller.signal.aborted) {
        timer = setTimeout(() => {
          void connect();
        }, delay);
        delay = Math.min(MAX_MS, delay * FACTOR);
      }
    };
    void connect();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [branchId, token]);
}
