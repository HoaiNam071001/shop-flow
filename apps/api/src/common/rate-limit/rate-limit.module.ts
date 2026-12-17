import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { RateLimitGuard } from './rate-limit.guard';
import { InMemoryRateLimiter, RATE_LIMITER } from './rate-limiter';

@Module({
  providers: [
    { provide: RATE_LIMITER, useClass: InMemoryRateLimiter },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
  exports: [RATE_LIMITER],
})
export class RateLimitModule {}
