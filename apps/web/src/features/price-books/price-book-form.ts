import {
  createPriceBookSchema,
  priceBookSchema,
  type CreatePriceBook,
  type PriceBook,
} from '@shopflow/contracts';
import { z } from 'zod';

const TIMEZONE = 'Asia/Ho_Chi_Minh';
const OFFSET = '+07:00';
const localFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;
const localClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
});
const dateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIMEZONE,
  dateStyle: 'short',
  timeStyle: 'short',
});

export function toUtc(value: string): string | null {
  const local = value.length === 'yyyy-mm-ddThh:mm'.length ? value + ':00' : value;
  const time = Date.parse(local + OFFSET);
  return localFormat.test(value) && Number.isFinite(time) ? new Date(time).toISOString() : null;
}
export function localDate(value?: string | null): string {
  return value ? localClock.format(new Date(value)).replace(' ', 'T').replace(',', '.') : '';
}
export function displayDate(value: string): string {
  return dateTime.format(new Date(value));
}

const local = z
  .string()
  .refine((value) => value === '' || toUtc(value) !== null)
  .transform(toUtc);
const fields = priceBookSchema
  .innerType()
  .omit({ id: true })
  .extend({ validFrom: local, validTo: local });
export const bookForm = fields.pipe(createPriceBookSchema);
export type BookFields = z.input<typeof bookForm>;
export type BookFormOutput = CreatePriceBook;

export function bookDefaults(book: PriceBook | undefined, branchId: string | null): BookFields {
  return {
    name: book?.name ?? '',
    branchId: book ? book.branchId : branchId,
    priority: book?.priority ?? 0,
    isActive: book?.isActive ?? true,
    validFrom: localDate(book?.validFrom),
    validTo: localDate(book?.validTo),
  };
}
