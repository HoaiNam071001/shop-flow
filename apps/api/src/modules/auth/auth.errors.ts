import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

/** A 401 with one of the stable error codes. Messages are safe to show to users. */
export function unauthorized(code: keyof typeof ERROR_CODES, message: string): AppError {
  return new AppError(ERROR_CODES[code], message, { status: HttpStatus.UNAUTHORIZED });
}
