import { HttpStatus } from '@nestjs/common';
import { type ErrorCode } from '@shopflow/contracts';

type AppErrorOptions = {
  status?: HttpStatus;
  details?: unknown;
  cause?: unknown;
};

/** Typed business error. The message is safe to show to users; internals go in `cause`. */
export class AppError extends Error {
  readonly status: HttpStatus;
  readonly details: unknown;

  constructor(
    readonly code: ErrorCode,
    message: string,
    options: AppErrorOptions = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'AppError';
    this.status = options.status ?? HttpStatus.BAD_REQUEST;
    this.details = options.details;
  }
}
