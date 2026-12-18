import { describe, expect, it } from 'vitest';

import {
  ERROR_CODES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PERMISSIONS,
  TOKEN_MAX_LENGTH,
  authUserSchema,
  errorResponseSchema,
  loginRequestSchema,
  loginResponseSchema,
  permissionKeySchema,
  refreshRequestSchema,
  refreshResponseSchema,
} from './index';

const email = 'staff@example.com';
const user = {
  id: '01912345-6789-7000-8000-000000000001',
  organizationId: '01912345-6789-7000-8000-000000000002',
  email,
  displayName: 'Staff',
  grants: [
    { roleKey: 'custom', branchId: null, permissions: ['catalog.manage'] },
    {
      roleKey: 'cashier',
      branchId: '01912345-6789-7000-8000-000000000003',
      permissions: ['order.create'],
    },
  ],
};
const tokens = { accessToken: 'access', refreshToken: 'rotated', expiresIn: 900 };

describe('loginRequestSchema', () => {
  it.each([1, PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH])(
    'preserves passwords of length %i',
    (length) => {
      const request = { email, password: 'x'.repeat(length - 1) + ' ' };
      expect(loginRequestSchema.parse(request)).toEqual(request);
    },
  );

  it.each([0, PASSWORD_MAX_LENGTH + 1])('rejects length %i', (length) => {
    expect(loginRequestSchema.safeParse({ email, password: 'x'.repeat(length) }).success).toBe(
      false,
    );
  });

  it('rejects invalid emails and extra fields', () => {
    const password = 'x'.repeat(PASSWORD_MIN_LENGTH);
    expect(loginRequestSchema.safeParse({ email: 'bad', password }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ email, password, grants: [] }).success).toBe(false);
  });
});

describe('loginResponseSchema', () => {
  it('preserves organization and branch grants', () => {
    const response = { ...tokens, user };
    expect(loginResponseSchema.parse(response)).toEqual(response);
    expect(loginResponseSchema.safeParse(tokens).success).toBe(false);
  });

  it('when the server adds a field then an older client still parses the response', () => {
    const parsed = loginResponseSchema.parse({
      ...tokens,
      extra: true,
      user: { ...user, locale: 'vi', grants: [{ roleKey: 'cashier', branchId: null, extra: 1 }] },
    });
    expect(parsed).toEqual({
      ...tokens,
      user: { ...user, grants: [{ roleKey: 'cashier', branchId: null, permissions: [] }] },
    });
  });

  it('when the server sends a permission this client does not know then it still parses', () => {
    const grants = [{ roleKey: 'cashier', branchId: null, permissions: ['future.thing'] }];
    expect(authUserSchema.parse({ ...user, grants }).grants).toEqual(grants);
  });

  it.each([
    { roleKey: 'custom' },
    { roleKey: 'custom', branchId: '' },
    { roleKey: ' ', branchId: null },
  ])('rejects invalid grants %o', (grant) => {
    expect(authUserSchema.safeParse({ ...user, grants: [grant] }).success).toBe(false);
  });
});

describe('token refresh', () => {
  it('requires a refresh token and returns a rotated token pair', () => {
    const request = { refreshToken: 'original' };
    expect(refreshRequestSchema.parse(request)).toEqual(request);
    expect(refreshRequestSchema.safeParse({ refreshToken: ' ' }).success).toBe(false);
    expect(refreshResponseSchema.parse(tokens)).toEqual(tokens);
    expect(refreshResponseSchema.safeParse({ ...tokens, refreshToken: '' }).success).toBe(false);
    expect(
      refreshResponseSchema.safeParse({ ...tokens, refreshToken: 'x'.repeat(TOKEN_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
  });

  it.each([0, -1, 1.5])('rejects invalid lifetime %i', (expiresIn) => {
    expect(refreshResponseSchema.safeParse({ ...tokens, expiresIn }).success).toBe(false);
  });
});

describe('permissionKeySchema', () => {
  it('accepts documented permission values only', () => {
    expect(permissionKeySchema.parse('report.profit.view')).toBe(PERMISSIONS.REPORT_PROFIT_VIEW);
    expect(permissionKeySchema.safeParse('order.unknown').success).toBe(false);
    expect(permissionKeySchema.safeParse('ORDER_CREATE').success).toBe(false);
  });
});

describe('auth errors', () => {
  it.each([
    ERROR_CODES.AUTH_INVALID_CREDENTIALS,
    ERROR_CODES.AUTH_TOKEN_EXPIRED,
    ERROR_CODES.AUTH_TOKEN_INVALID,
    ERROR_CODES.AUTH_TOKEN_REVOKED,
  ])('accepts %s in the error envelope', (code) => {
    const response = { error: { code, message: 'Access denied' } };
    expect(errorResponseSchema.parse(response)).toEqual(response);
  });
});
