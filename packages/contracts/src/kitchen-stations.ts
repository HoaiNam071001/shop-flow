import { z } from 'zod';

/** Product type behavior that marks items prepared at a station; only these types take a route. */
export const NEEDS_PREP_BEHAVIOR = 'needs_prep';

export const STATION_NAME_MAX = 40;
export const PRINTER_NAME_MAX = 40;
export const STATIONS_PER_BRANCH_MAX = 30;
export const PRINTERS_PER_BRANCH_MAX = 20;
/** Product types plus categories one station may take. */
export const STATION_ROUTES_MAX = 200;
export const PRINTER_COPIES_MAX = 5;
export const PRINTER_PORT_MAX = 65_535;
export const PRINTER_PORT_DEFAULT = 9100;

/**
 * Suggested station colours: the `--cat-*` category tokens plus red and grey. A station may also
 * store any other `#rrggbb`, so a shop can match its own signage.
 */
export const STATION_COLOR_PRESETS = [
  { key: 'indigo', hex: '#3e63dd' },
  { key: 'teal', hex: '#0f8a7e' },
  { key: 'green', hex: '#2e9e5b' },
  { key: 'gold', hex: '#d68c14' },
  { key: 'orange', hex: '#d36e1e' },
  { key: 'red', hex: '#d6343a' },
  { key: 'pink', hex: '#c2417a' },
  { key: 'grey', hex: '#636a76' },
] as const;
export const STATION_COLOR_DEFAULT = STATION_COLOR_PRESETS[0].hex;
const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/;
export const PRINTER_CONNECTIONS = ['lan', 'usb', 'bluetooth'] as const;
/** Thermal paper roll widths in millimetres. */
export const PAPER_NARROW_MM = 58;
export const PAPER_WIDE_MM = 80;
export const PRINTER_PAPER_WIDTHS = [PAPER_NARROW_MM, PAPER_WIDE_MM] as const;

/** `details.reason` of the CONFLICT errors of the kitchen setup endpoints. */
export const KITCHEN_SETUP_CONFLICTS = {
  nameTaken: 'name_taken',
  limit: 'limit_reached',
  printerInUse: 'printer_in_use',
  defaultStation: 'default_station',
  orderMismatch: 'order_mismatch',
} as const;

const IPV4_PATTERN = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const id = z.string().uuid();
const idList = z.array(id).max(STATION_ROUTES_MAX);

function noRepeats(ids: readonly string[]): boolean {
  return new Set(ids).size === ids.length;
}

/** A `#rrggbb` colour, stored lower case. */
export const stationColorSchema = z.string().trim().toLowerCase().regex(HEX_COLOR_PATTERN);
export const printerConnectionSchema = z.enum(PRINTER_CONNECTIONS);
export const paperWidthSchema = z.union([z.literal(PAPER_NARROW_MM), z.literal(PAPER_WIDE_MM)]);

/** What a manager fills in for one station (A52). Saving moves the routes it takes from others. */
export const stationInputSchema = z
  .object({
    name: z.string().trim().min(1).max(STATION_NAME_MAX),
    color: stationColorSchema,
    printerId: id.nullable(),
    productTypeIds: idList,
    categoryIds: idList,
    autoPrint: z.boolean(),
    showOnScreen: z.boolean(),
  })
  .strict()
  .refine(
    ({ productTypeIds, categoryIds }) =>
      productTypeIds.length + categoryIds.length <= STATION_ROUTES_MAX,
    { message: 'Too many routes', path: ['categoryIds'] },
  )
  .refine(({ productTypeIds }) => noRepeats(productTypeIds), {
    message: 'Duplicate product type',
    path: ['productTypeIds'],
  })
  .refine(({ categoryIds }) => noRepeats(categoryIds), {
    message: 'Duplicate category',
    path: ['categoryIds'],
  });

export const stationSchema = z.object({
  id,
  name: z.string(),
  color: stationColorSchema,
  printerId: id.nullable(),
  productTypeIds: z.array(id),
  categoryIds: z.array(id),
  autoPrint: z.boolean(),
  showOnScreen: z.boolean(),
  isActive: z.boolean(),
  sort: z.number().int(),
});

export const stationActiveSchema = z.object({ isActive: z.boolean() }).strict();
export const stationOrderSchema = z
  .object({ ids: z.array(id).min(1).max(STATIONS_PER_BRANCH_MAX) })
  .strict()
  .refine(({ ids }) => noRepeats(ids), { message: 'Duplicate station', path: ['ids'] });
export const defaultStationSchema = z.object({ stationId: id }).strict();

/** A printer of the branch. `host` and `port` belong to LAN printers only. */
export const printerInputSchema = z
  .object({
    name: z.string().trim().min(1).max(PRINTER_NAME_MAX),
    connection: printerConnectionSchema,
    host: z.string().trim().regex(IPV4_PATTERN).nullable(),
    port: z.number().int().min(1).max(PRINTER_PORT_MAX).nullable(),
    paperWidth: paperWidthSchema,
    copies: z.number().int().min(1).max(PRINTER_COPIES_MAX),
  })
  .strict()
  .superRefine(({ connection, host, port }, ctx) => {
    const lan = connection === 'lan';
    if (lan !== (host !== null)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['host'], message: 'LAN printers only' });
    }
    if (lan !== (port !== null)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['port'], message: 'LAN printers only' });
    }
  });

export const printerSchema = z.object({
  id,
  name: z.string(),
  connection: printerConnectionSchema,
  host: z.string().nullable(),
  port: z.number().int().nullable(),
  paperWidth: paperWidthSchema,
  copies: z.number().int(),
});

/**
 * Every station (in display order) and printer of one branch. Both lists are capped per branch,
 * so the screen reads and every write answers the whole setup in one response.
 */
export const kitchenSetupSchema = z.object({
  stations: z.array(stationSchema),
  printers: z.array(printerSchema),
  defaultStationId: id.nullable(),
});

export type StationColorPreset = (typeof STATION_COLOR_PRESETS)[number];
export type PrinterConnection = z.infer<typeof printerConnectionSchema>;
export type PaperWidth = z.infer<typeof paperWidthSchema>;
export type StationInput = z.infer<typeof stationInputSchema>;
export type Station = z.infer<typeof stationSchema>;
export type StationActive = z.infer<typeof stationActiveSchema>;
export type StationOrder = z.infer<typeof stationOrderSchema>;
export type DefaultStation = z.infer<typeof defaultStationSchema>;
export type PrinterInput = z.infer<typeof printerInputSchema>;
export type Printer = z.infer<typeof printerSchema>;
export type KitchenSetup = z.infer<typeof kitchenSetupSchema>;
