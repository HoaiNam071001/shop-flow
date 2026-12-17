import { type Prisma } from '@prisma/client';

import {
  MAX_JSON_DEPTH,
  REDACTED_VALUE,
  SENSITIVE_KEY_PATTERN,
  TRUNCATED_VALUE,
} from './audit.constants';

/** Prisma's own recursive JSON type, so the result is always accepted by a `Json` column. */
export type AuditJsonNode = Prisma.JsonValue;

/** A top-level JSON value. `null` is dropped because the column stores "no value" as SQL NULL. */
export type AuditJsonValue = Exclude<AuditJsonNode, null>;

/** Values that need no recursion. Returns undefined for anything that is not a scalar. */
function convertScalar(value: unknown): AuditJsonNode | undefined {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return value instanceof Date ? value.toISOString() : undefined;
}

function convertObject(value: object, depth: number): AuditJsonNode {
  const result: Prisma.JsonObject = {};
  for (const [key, child] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      result[key] = REDACTED_VALUE;
      continue;
    }
    const converted = convert(child, depth + 1);
    if (converted !== undefined) {
      result[key] = converted;
    }
  }
  return result;
}

function convert(value: unknown, depth: number): AuditJsonNode | undefined {
  if (depth > MAX_JSON_DEPTH) {
    return TRUNCATED_VALUE;
  }
  const scalar = convertScalar(value);
  if (scalar !== undefined) {
    return scalar;
  }
  if (Array.isArray(value)) {
    return value.map((item) => convert(item, depth + 1) ?? null);
  }
  return typeof value === 'object' && value !== null ? convertObject(value, depth) : undefined;
}

/**
 * Turns any value into JSON that is safe to store in the audit log: dates become ISO strings,
 * bigint becomes a string, and the value of any key that looks like a secret is replaced.
 */
export function toAuditJson(value: unknown): AuditJsonValue | undefined {
  return convert(value, 0) ?? undefined;
}
