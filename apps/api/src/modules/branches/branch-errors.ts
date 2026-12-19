import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES, type BranchConflict } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

export const branchNotFound = (): AppError =>
  new AppError(ERROR_CODES.NOT_FOUND, 'Branch not found', { status: HttpStatus.NOT_FOUND });

/** Creating, stopping or restarting a branch needs `branch.manage` for the whole organization. */
export const organizationWideOnly = (): AppError =>
  new AppError(ERROR_CODES.FORBIDDEN, 'Only an organization-wide manager can do this', {
    status: HttpStatus.FORBIDDEN,
  });

export const branchConflict = (message: string, details: BranchConflict): AppError =>
  new AppError(ERROR_CODES.CONFLICT, message, { status: HttpStatus.CONFLICT, details });
