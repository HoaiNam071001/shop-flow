import { type RealtimeEvent } from '@shopflow/contracts';

export type RealtimeListener = (event: RealtimeEvent) => void;

/**
 * Fan-out of realtime events across API instances. `publish` never throws: a lost event only
 * delays a screen until its fallback refetch, it must not fail the write that caused it.
 */
export abstract class EventBus {
  abstract publish(event: RealtimeEvent): void;
  /** Returns the unsubscribe function. */
  abstract subscribe(listener: RealtimeListener): () => void;
}

/** In-process bus: tests, and the listeners' side of the Redis bus. */
export class LocalEventBus extends EventBus {
  private readonly listeners = new Set<RealtimeListener>();

  publish(event: RealtimeEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  subscribe(listener: RealtimeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
