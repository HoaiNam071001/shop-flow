import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type RoleConflict } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

export const roleNotFound = (): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, 'Role not found', { status: HttpStatus.NOT_FOUND });

export const roleConflict = (message: string, details: RoleConflict): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT, details });

export const unknownPermission = (): AppError =>
  new AppError(ERROR_CODES.VALIDATION_FAILED, 'A permission is not known to this server', {
    status: HttpStatus.BAD_REQUEST,
  });
