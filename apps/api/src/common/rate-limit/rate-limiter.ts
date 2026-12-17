import { RATE_LIMIT_MAX_TRACKED_KEYS } from './rate-limit.constants';

export const RATE_LIMITER = Symbol('RATE_LIMITER');

export type RateLimitDecision = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/** Counts hits per key. Swap the implementation (for example Redis) without touching callers. */
export type RateLimiter = {
  hit(key: string, limit: number, windowMs: number): Promise<RateLimitDecision>;
};

type Window = { count: number; resetsAt: number };

const MS_PER_SECOND = 1000;

/**
 * Fixed-window counter held in this process. Enough for one API instance; with several
 * instances each keeps its own count, so the real limit is multiplied by the instance count.
 */
export class InMemoryRateLimiter implements RateLimiter {
  private readonly windows = new Map<string, Window>();

  hit(key: string, limit: number, windowMs: number): Promise<RateLimitDecision> {
    const now = Date.now();
    this.dropExpired(now);
    const current = this.windows.get(key);
    const window =
      current && current.resetsAt > now ? current : { count: 0, resetsAt: now + windowMs };
    window.count += 1;
    this.windows.set(key, window);
    if (window.count <= limit) {
      return Promise.resolve({ allowed: true });
    }
    const retryAfterSeconds = Math.ceil((window.resetsAt - now) / MS_PER_SECOND);
    return Promise.resolve({ allowed: false, retryAfterSeconds });
  }

  private dropExpired(now: number): void {
    if (this.windows.size < RATE_LIMIT_MAX_TRACKED_KEYS) {
      return;
    }
    for (const [key, window] of this.windows) {
      if (window.resetsAt <= now) {
        this.windows.delete(key);
      }
    }
  }
}
