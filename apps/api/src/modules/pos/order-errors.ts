import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

export const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });

export const conflict = (message: string, details?: unknown): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT, details });

export const invalid = (message: string, details?: unknown): AppError =>
  new AppError(ERROR_CODES.VALIDATION_FAILED, message, { status: HttpStatus.BAD_REQUEST, details });

export const stepDisabled = (): AppError =>
  new AppError(ERROR_CODES.ORDER_STEP_DISABLED, 'This order step is disabled at the branch', {
    status: HttpStatus.CONFLICT,
  });

/** The client edited an order someone else changed since: it must reload, never overwrite. */
export const staleVersion = (currentVersion?: number): AppError =>
  new AppError(ERROR_CODES.ORDER_VERSION_CONFLICT, 'The order was changed by someone else', {
    status: HttpStatus.CONFLICT,
    details: currentVersion === undefined ? undefined : { currentVersion },
  });
