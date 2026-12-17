import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { realtimeEventSchema, type RealtimeEvent } from '@shopflow/contracts';
import { Redis } from 'ioredis';

import { getEnv } from '@/config/env';

import { EventBus, LocalEventBus, type RealtimeListener } from './event-bus';

const CHANNEL = 'shopflow:realtime';

/** One Redis channel shared by every API instance; each instance relays to its own streams. */
@Injectable()
export class RedisEventBus extends EventBus implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisEventBus.name);
  private readonly local = new LocalEventBus();
  private readonly publisher = new Redis(getEnv().REDIS_URL, { lazyConnect: true });
  private readonly subscriber = new Redis(getEnv().REDIS_URL, { lazyConnect: true });

  /** Not awaited: the API starts without Redis, screens then live on their fallback refetch. */
  onModuleInit(): void {
    this.subscriber.on('message', (_channel: string, message: string) => {
      this.relay(message);
    });
    this.subscriber.subscribe(CHANNEL).catch((error: unknown) => {
      this.logger.error({ err: error }, 'Realtime subscription failed');
    });
  }

  onModuleDestroy(): void {
    this.publisher.disconnect();
    this.subscriber.disconnect();
  }

  publish(event: RealtimeEvent): void {
    this.publisher.publish(CHANNEL, JSON.stringify(event)).catch((error: unknown) => {
      this.logger.warn({ err: error, type: event.type }, 'Realtime event was not published');
    });
  }

  subscribe(listener: RealtimeListener): () => void {
    return this.local.subscribe(listener);
  }

  private relay(message: string): void {
    let raw: unknown;
    try {
      raw = JSON.parse(message);
    } catch (error) {
      this.logger.warn({ err: error }, 'Realtime message is not JSON');
      return;
    }
    const parsed = realtimeEventSchema.safeParse(raw);
    if (!parsed.success) {
      this.logger.warn('Realtime message does not match the event schema');
      return;
    }
    this.local.publish(parsed.data);
  }
}
