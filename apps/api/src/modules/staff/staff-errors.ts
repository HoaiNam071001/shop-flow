import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type StaffConflict } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

export const staffNotFound = (): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, 'Staff member not found', { status: HttpStatus.NOT_FOUND });

export const staffConflict = (message: string, details: StaffConflict): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT, details });

/** A grant names a role or branch that is not in the caller's organization. */
export const unknownGrantTarget = (): AppError =>
  new AppError(ERROR_CODES.VALIDATION_FAILED, 'A role or branch in the grants does not exist', {
    status: HttpStatus.BAD_REQUEST,
  });
