import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ERROR_CODES, type ErrorCode, type ErrorResponse } from '@shopflow/contracts';
import { type Request, type Response } from 'express';
import { ZodError } from 'zod';

import { AppError } from './app-error';

type Mapped = { status: number; body: ErrorResponse['error'] };

const SERVER_ERROR_STATUS: number = HttpStatus.INTERNAL_SERVER_ERROR;
const CLIENT_ERROR_STATUS: number = HttpStatus.BAD_REQUEST;

const STATUS_TO_CODE: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ERROR_CODES.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ERROR_CODES.UNAUTHENTICATED,
  [HttpStatus.FORBIDDEN]: ERROR_CODES.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ERROR_CODES.NOT_FOUND,
  [HttpStatus.CONFLICT]: ERROR_CODES.CONFLICT,
  [HttpStatus.TOO_MANY_REQUESTS]: ERROR_CODES.RATE_LIMITED,
};

function codeForStatus(status: number): ErrorCode {
  const mapped = STATUS_TO_CODE[status];
  if (mapped) {
    return mapped;
  }
  return status >= CLIENT_ERROR_STATUS && status < SERVER_ERROR_STATUS
    ? ERROR_CODES.BAD_REQUEST
    : ERROR_CODES.INTERNAL_ERROR;
}

function mapException(exception: unknown): Mapped {
  if (exception instanceof AppError) {
    return {
      status: exception.status,
      body: { code: exception.code, message: exception.message, details: exception.details },
    };
  }
  if (exception instanceof ZodError) {
    return {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid request',
        details: exception.issues,
      },
    };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    return {
      status,
      body: {
        code: codeForStatus(status),
        message: exception.message,
      },
    };
  }
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { code: ERROR_CODES.INTERNAL_ERROR, message: 'Internal server error' },
  };
}

/** Turns every error into `{ error: { code, message, details, requestId } }`. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { id?: unknown }>();
    const response = http.getResponse<Response>();
    const { status, body } = mapException(exception);
    const requestId = typeof request.id === 'string' ? request.id : undefined;
    if (status >= SERVER_ERROR_STATUS) {
      this.logger.error({ err: exception, requestId }, 'Unhandled error');
    }
    response.status(status).json({ error: { ...body, requestId } } satisfies ErrorResponse);
  }
}
