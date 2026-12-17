import { describe, expect, it } from 'vitest';

import { toAuditJson } from './audit-json';
import { MAX_JSON_DEPTH, REDACTED_VALUE, TRUNCATED_VALUE } from './audit.constants';

describe('toAuditJson', () => {
  it('when a key looks like a secret then its value is replaced at any depth', () => {
    const result = toAuditJson({
      email: 'a@example.com',
      passwordHash: 'x',
      nested: { refreshToken: 'y', list: [{ apiKey: 'z', ok: 1 }] },
    });

    expect(result).toEqual({
      email: 'a@example.com',
      passwordHash: REDACTED_VALUE,
      nested: { refreshToken: REDACTED_VALUE, list: [{ apiKey: REDACTED_VALUE, ok: 1 }] },
    });
  });

  it('when values are not plain JSON then they are converted', () => {
    const result = toAuditJson({
      at: new Date('2026-12-17T00:00:00.000Z'),
      amount: 9_007_199_254_740_993n,
      missing: undefined,
      callback: () => 1,
    });

    expect(result).toEqual({ at: '2026-12-17T00:00:00.000Z', amount: '9007199254740993' });
  });

  it('when the value is null or undefined then there is nothing to store', () => {
    expect(toAuditJson(null)).toBeUndefined();
    expect(toAuditJson(undefined)).toBeUndefined();
  });

  it('when an object refers to itself then it is cut off instead of looping', () => {
    const loop: { self?: unknown } = {};
    loop.self = loop;

    const serialized = JSON.stringify(toAuditJson(loop));

    expect(serialized).toContain(TRUNCATED_VALUE);
    expect(serialized.split('self').length - 1).toBeLessThanOrEqual(MAX_JSON_DEPTH + 1);
  });
});
