import { SetMetadata } from '@nestjs/common';
import { type Request } from 'express';

import { RATE_LIMIT_METADATA_KEY } from './rate-limit.constants';

export type RateLimitRule = {
  /** Names the counter, so two rules or two routes never share one. */
  name: string;
  limit: number;
  windowSeconds: number;
  /** What the counter is kept per. Return null to skip the rule for this request. */
  keyOf: (request: Request) => string | null;
};

/** Limits how often a route may be called. Every rule must pass. */
export const RateLimit = (...rules: RateLimitRule[]): MethodDecorator =>
  SetMetadata(RATE_LIMIT_METADATA_KEY, rules);
