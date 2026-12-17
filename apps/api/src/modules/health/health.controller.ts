import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { type HealthResponse } from '@shopflow/contracts';
import { type Response } from 'express';

import { DatabaseHealth } from './database-health';

@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseHealth) {}

  /** Liveness: the process is running. Never touches dependencies. */
  @Get()
  live(): HealthResponse {
    return { status: 'ok' };
  }

  /** Readiness: dependencies are reachable. 503 when any check is down. */
  @Get('ready')
  async ready(@Res({ passthrough: true }) response: Response): Promise<HealthResponse> {
    const databaseUp = await this.database.isUp();
    if (!databaseUp) {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return {
      status: databaseUp ? 'ok' : 'degraded',
      checks: { database: databaseUp ? 'up' : 'down' },
    };
  }
}
