import { describe, expect, it } from 'vitest';

import { ERROR_CODES, errorResponseSchema } from './errors';
import { moneySchema } from './money';
import { cursorQuerySchema, PAGE_SIZE_DEFAULT } from './pagination';

describe('errorResponseSchema', () => {
  it('accepts the standard error envelope', () => {
    const parsed = errorResponseSchema.parse({
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Không tìm thấy', requestId: 'r1' },
    });
    expect(parsed.error.code).toBe('NOT_FOUND');
  });

  it('rejects an unknown error code', () => {
    expect(errorResponseSchema.safeParse({ error: { code: 'NOPE', message: 'x' } }).success).toBe(
      false,
    );
  });
});

describe('cursorQuerySchema', () => {
  it('applies the default page size and coerces strings', () => {
    expect(cursorQuerySchema.parse({}).limit).toBe(PAGE_SIZE_DEFAULT);
    expect(cursorQuerySchema.parse({ limit: '50' }).limit).toBe(50);
  });

  it('rejects page sizes above the maximum and unknown keys', () => {
    expect(cursorQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(cursorQuerySchema.safeParse({ page: 2 }).success).toBe(false);
  });
});

describe('moneySchema', () => {
  it('only accepts integers', () => {
    expect(moneySchema.safeParse(147000).success).toBe(true);
    expect(moneySchema.safeParse(1.5).success).toBe(false);
  });
});
