import { HttpStatus, type PipeTransform } from '@nestjs/common';
import { ERROR_CODES } from '@shopflow/contracts';
import { type z } from 'zod';

import { AppError } from '@/common/errors/app-error';

/** Validates a body, query or param against a strict Zod schema at the HTTP boundary. */
export class ZodValidationPipe<Output> implements PipeTransform<unknown, Output> {
  constructor(private readonly schema: z.ZodType<Output, z.ZodTypeDef, unknown>) {}

  transform(value: unknown): Output {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new AppError(ERROR_CODES.VALIDATION_FAILED, 'Request validation failed', {
        status: HttpStatus.BAD_REQUEST,
        details: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    return result.data;
  }
}
