import { Controller, Get, Param, ParseUUIDPipe, Req, Res } from '@nestjs/common';
import { type Request, type Response } from 'express';

import { CurrentUser, type AuthContext } from '@/modules/auth';

import { RealtimeStreams } from './realtime-streams.service';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('realtime')
export class RealtimeController {
  constructor(private readonly streams: RealtimeStreams) {}

  /** `text/event-stream` of `order.changed` events; authorised by the Authorization header. */
  @Get('branches/:branchId')
  async branch(
    @CurrentUser() auth: AuthContext,
    @Param('branchId', uuid) branchId: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.streams.assertListener(auth, branchId);
    this.streams.stream(branchId, request, response);
  }
}
