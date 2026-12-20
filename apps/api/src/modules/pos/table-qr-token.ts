import { randomBytes } from 'node:crypto';

const TOKEN_BYTES = 16;

/** A new unguessable table token: 16 random bytes, 22 base64url characters. */
export function newTableQrToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}
