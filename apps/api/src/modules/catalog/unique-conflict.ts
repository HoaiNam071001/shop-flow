import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ERROR_CODES } from '@shopflow/contracts';

import { AppError } from '@/common/errors/app-error';

const UNIQUE_VIOLATION = 'P2002';

/** Turns a unique-key violation into the typed CONFLICT error; everything else is rethrown. */
export async function orConflict<T>(work: Promise<T>, message: string): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION) {
      throw new AppError(ERROR_CODES.CONFLICT, message, {
        status: HttpStatus.CONFLICT,
        cause: error,
      });
    }
    throw error;
  }
}
