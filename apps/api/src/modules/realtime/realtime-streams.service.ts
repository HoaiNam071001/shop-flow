import { HttpStatus, Injectable, type BeforeApplicationShutdown } from '@nestjs/common';
import { ERROR_CODES, type RealtimeEvent } from '@shopflow/contracts';
import { type Request, type Response } from 'express';

import { AppError } from '@/common/errors/app-error';
import { type AuthContext } from '@/modules/auth';

import { EventBus } from './event-bus';
import { RealtimeBranches } from './realtime.types';

/** A comment line every so often keeps proxies from closing an idle stream. */
export const HEARTBEAT_MS = 25_000;
/** How long a client waits before reconnecting after the stream drops. */
const RETRY_MS = 3_000;

/** Server-sent event streams of one branch's changes (docs/17-kitchen.md). */
@Injectable()
export class RealtimeStreams implements BeforeApplicationShutdown {
  private readonly open = new Set<Response>();

  constructor(
    private readonly bus: EventBus,
    private readonly branches: RealtimeBranches,
  ) {}

  /** Any role at the branch may listen: events carry ids only, data is read through the API. */
  async assertListener(auth: AuthContext, branchId: string): Promise<void> {
    const granted = auth.grants.some((g) => g.branchId === null || g.branchId === branchId);
    if (!granted || !(await this.branches.exists(auth.organizationId, branchId))) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 'Branch not found', {
        status: HttpStatus.NOT_FOUND,
      });
    }
  }

  stream(branchId: string, request: Request, response: Response): void {
    response.status(HttpStatus.OK);
    response.set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    response.flushHeaders();
    response.write(`retry: ${String(RETRY_MS)}\n\n`);
    const unsubscribe = this.bus.subscribe((event) => {
      if (event.branchId === branchId) {
        response.write(format(event));
      }
    });
    const heartbeat = setInterval(() => response.write(': ping\n\n'), HEARTBEAT_MS);
    this.open.add(response);
    request.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
      this.open.delete(response);
    });
  }

  /** Open streams would keep the HTTP server from closing. */
  beforeApplicationShutdown(): void {
    for (const response of this.open) {
      response.end();
    }
  }
}

function format(event: RealtimeEvent): string {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}
