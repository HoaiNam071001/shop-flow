import { type ArgumentsHost, HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { ERROR_CODES } from '@shopflow/contracts';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { AppError } from './app-error';
import { HttpExceptionFilter } from './http-exception.filter';

function run(exception: unknown) {
  const json = vi.fn();
  const status = vi.fn((_code: number) => ({ json }));
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ id: 'req-1' }), getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  new HttpExceptionFilter().catch(exception, host);
  return { status: status.mock.calls[0]?.[0], body: json.mock.calls[0]?.[0] as unknown };
}

describe('HttpExceptionFilter', () => {
  it('maps AppError to its status, code and message', () => {
    const result = run(
      new AppError(ERROR_CODES.CONFLICT, 'Mã SKU đã tồn tại.', { status: HttpStatus.CONFLICT }),
    );
    expect(result.status).toBe(HttpStatus.CONFLICT);
    expect(result.body).toEqual({
      error: {
        code: 'CONFLICT',
        message: 'Mã SKU đã tồn tại.',
        details: undefined,
        requestId: 'req-1',
      },
    });
  });

  it('maps Zod errors to VALIDATION_FAILED', () => {
    const parsed = z.object({ name: z.string() }).safeParse({});
    const result = run(parsed.error);
    expect(result.status).toBe(HttpStatus.BAD_REQUEST);
    expect(result.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });

  it('maps Nest HTTP exceptions by status', () => {
    expect(run(new NotFoundException()).body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('maps unlisted 4xx statuses to BAD_REQUEST, not INTERNAL_ERROR', () => {
    const result = run(new HttpException('Unsupported', HttpStatus.UNSUPPORTED_MEDIA_TYPE));
    expect(result.status).toBe(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
    expect(result.body).toMatchObject({ error: { code: 'BAD_REQUEST' } });
  });

  it('never leaks internal messages of unknown errors', () => {
    const result = run(new Error('db password is hunter2'));
    expect(result.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(JSON.stringify(result.body)).not.toContain('hunter2');
  });
});
