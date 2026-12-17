import { type IncomingMessage } from 'node:http';

import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** The request id set by the logger (the `x-request-id` header or a generated one). */
export const RequestId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | undefined => {
    const { id } = context.switchToHttp().getRequest<IncomingMessage>();
    return typeof id === 'string' ? id : undefined;
  },
);
