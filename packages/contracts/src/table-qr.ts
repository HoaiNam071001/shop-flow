import { z } from 'zod';

import { cursorQuerySchema, pageSchema } from './pagination';
import { TABLE_CODE_MAX_LENGTH, TABLE_ZONE_MAX_LENGTH } from './pos-tables';

/** One print run holds at most this many tables (A51). */
export const TABLE_QR_PRINT_MAX = 100;
/** A QR token is 16 random bytes in base64url. */
export const TABLE_QR_TOKEN_LENGTH = 22;

const id = z.string().uuid();
const token = z
  .string()
  .length(TABLE_QR_TOKEN_LENGTH)
  .regex(/^[A-Za-z0-9_-]+$/);

/** A table in the QR print list. `token` is null until someone issues it. */
export const tableQrSchema = z.object({
  id,
  code: z.string().max(TABLE_CODE_MAX_LENGTH),
  zone: z.string().max(TABLE_ZONE_MAX_LENGTH).nullable(),
  token: token.nullable(),
});

export const tableQrQuerySchema = cursorQuerySchema.extend({ cursor: id.optional() });
/** `enabled` says whether guests can order by QR at the branch; every page repeats it. */
export const tableQrPageSchema = pageSchema(tableQrSchema).extend({ enabled: z.boolean() });
export const tableQrIssuedSchema = z.object({ id, token });
export const tableQrSettingsSchema = z.object({ enabled: z.boolean() }).strict();

export type TableQr = z.infer<typeof tableQrSchema>;
export type TableQrQuery = z.infer<typeof tableQrQuerySchema>;
export type TableQrPage = z.infer<typeof tableQrPageSchema>;
export type TableQrIssued = z.infer<typeof tableQrIssuedSchema>;
export type TableQrSettings = z.infer<typeof tableQrSettingsSchema>;
