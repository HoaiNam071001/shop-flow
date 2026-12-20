import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

export function missingPriceResource(): AppError {
  return new AppError(ERROR_CODES.NOT_FOUND, 'Resource not found', {
    status: HttpStatus.NOT_FOUND,
  });
}

export function priceBookChanged(): AppError {
  return new AppError(ERROR_CODES.CONFLICT, 'Price book changed', { status: HttpStatus.CONFLICT });
}
