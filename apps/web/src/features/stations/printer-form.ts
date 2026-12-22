import {
  PAPER_WIDE_MM,
  PRINTER_COPIES_MAX,
  PRINTER_NAME_MAX,
  PRINTER_PORT_DEFAULT,
  PRINTER_PORT_MAX,
  paperWidthSchema,
  printerConnectionSchema,
  printerInputSchema,
  type Printer,
  type PrinterInput,
} from '@shopflow/contracts';
import { z } from 'zod';

import { t, tf } from '@/i18n';

const hostShape = printerInputSchema.innerType().shape.host.unwrap();

/** Form values are what the inputs hold: text for the address, numbers as typed. */
export const printerFormSchema = z
  .object({
    name: z.string().trim().min(1, t('printers.nameRequired')).max(PRINTER_NAME_MAX),
    connection: printerConnectionSchema,
    host: z.string().trim(),
    /** NaN while the box is empty; only LAN printers need it. */
    port: z.number().or(z.nan()),
    paperWidth: z.string().pipe(z.coerce.number().pipe(paperWidthSchema)),
    copies: z
      .number({ invalid_type_error: tf('printers.copiesInvalid', { max: PRINTER_COPIES_MAX }) })
      .int()
      .min(1, tf('printers.copiesInvalid', { max: PRINTER_COPIES_MAX }))
      .max(PRINTER_COPIES_MAX, tf('printers.copiesInvalid', { max: PRINTER_COPIES_MAX })),
  })
  .superRefine((form, ctx) => {
    if (form.connection !== 'lan') {
      return;
    }
    if (!hostShape.safeParse(form.host).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['host'],
        message: t('printers.hostInvalid'),
      });
    }
    if (!Number.isInteger(form.port) || form.port < 1 || form.port > PRINTER_PORT_MAX) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['port'],
        message: tf('printers.portInvalid', { max: PRINTER_PORT_MAX }),
      });
    }
  });
export type PrinterFormValues = z.input<typeof printerFormSchema>;
export type PrinterFormOutput = z.output<typeof printerFormSchema>;

const NEW_PRINTER: PrinterFormValues = {
  name: '',
  connection: 'lan',
  host: '',
  port: PRINTER_PORT_DEFAULT,
  paperWidth: String(PAPER_WIDE_MM),
  copies: 1,
};

export function printerDefaults(printer?: Printer): PrinterFormValues {
  if (!printer) {
    return NEW_PRINTER;
  }
  const { name, connection, copies } = printer;
  return {
    name,
    connection,
    copies,
    host: printer.host ?? '',
    port: printer.port ?? PRINTER_PORT_DEFAULT,
    paperWidth: String(printer.paperWidth),
  };
}

/** Only LAN printers keep an address and a port. */
export function printerInput(form: PrinterFormOutput): PrinterInput {
  const lan = form.connection === 'lan';
  return {
    name: form.name,
    connection: form.connection,
    host: lan ? form.host : null,
    port: lan ? form.port : null,
    paperWidth: form.paperWidth,
    copies: form.copies,
  };
}
