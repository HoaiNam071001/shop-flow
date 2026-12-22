import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type PAYMENT_SETUP_CONFLICTS } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

type ConflictReason = (typeof PAYMENT_SETUP_CONFLICTS)[keyof typeof PAYMENT_SETUP_CONFLICTS];

export const notFound = (what: string): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, `${what} not found`, { status: HttpStatus.NOT_FOUND });

/** A write the current setup does not allow; `details.reason` tells the screen which one. */
export const setupConflict = (message: string, reason: ConflictReason): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, {
    status: HttpStatus.CONFLICT,
    details: { reason },
  });

/** Ids in the body that are not usable in this organization, listed by field. */
export const invalidTargets = (details: Record<string, string[]>): AppError =>
  new AppError(ERROR_CODES.VALIDATION_FAILED, 'Some referenced records cannot be used', {
    status: HttpStatus.BAD_REQUEST,
    details,
  });
