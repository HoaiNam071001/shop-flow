import { createPriceBookSchema, updatePriceBookSchema, type PriceBook } from '@shopflow/contracts';
import { z } from 'zod';

import { CATALOG_API } from '@/lib/catalog-api';
export const books = `${CATALOG_API}/price-books`;
export const bookPath = (id: string): string => `${books}/${id}`;
const offset = '+07:00';
const local = z.string().transform((value) => {
  if (value === '') {
    return null;
  }
  const stamp = /T\d{2}:\d{2}$/.test(value) ? value + ':00' : value;
  return stamp + offset;
});
const fields = createPriceBookSchema.innerType().extend({
  branchId: createPriceBookSchema.innerType().shape.branchId.removeDefault(),
  priority: createPriceBookSchema.innerType().shape.priority.removeDefault(),
  isActive: z.boolean(),
  validFrom: local,
  validTo: local,
});
export const bookForm = fields.pipe(createPriceBookSchema);
export const editForm = fields.pipe(updatePriceBookSchema);
const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
});
export function localDate(value?: string | null): string {
  return value ? formatter.format(new Date(value)).replace(' ', 'T').replace(',', '.') : '';
}
export function defaults(book?: PriceBook): z.input<typeof fields> {
  return {
    name: book?.name ?? '',
    branchId: book ? book.branchId : null,
    priority: book?.priority ?? 0,
    isActive: book?.isActive ?? true,
    validFrom: localDate(book?.validFrom),
    validTo: localDate(book?.validTo),
  };
}
