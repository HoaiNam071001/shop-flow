import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Request, type Response } from 'express';

import { RATE_LIMIT_METADATA_KEY, RATE_LIMIT_RETRY_AFTER_HEADER } from './rate-limit.constants';
import { type RateLimitRule } from './rate-limit.decorator';
import { RATE_LIMITER, type RateLimiter } from './rate-limiter';

const MS_PER_SECOND = 1000;

/** Enforces `@RateLimit` rules. Routes without the decorator are not limited. */
@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(RATE_LIMITER) private readonly limiter: RateLimiter,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rules = this.reflector.get<RateLimitRule[] | undefined>(
      RATE_LIMIT_METADATA_KEY,
      context.getHandler(),
    );
    if (!rules) {
      return true;
    }
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    for (const rule of rules) {
      const subject = rule.keyOf(request);
      if (subject === null) {
        continue;
      }
      const decision = await this.limiter.hit(
        `${rule.name}:${subject}`,
        rule.limit,
        rule.windowSeconds * MS_PER_SECOND,
      );
      if (!decision.allowed) {
        http
          .getResponse<Response>()
          .setHeader(RATE_LIMIT_RETRY_AFTER_HEADER, String(decision.retryAfterSeconds));
        throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS);
      }
    }
    return true;
  }
}
