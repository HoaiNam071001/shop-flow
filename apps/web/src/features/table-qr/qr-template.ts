import { z } from 'zod';

export const QR_PAPER_IDS = ['a4-6', 'a4-12', 'tent'] as const;
export type QrPaperId = (typeof QR_PAPER_IDS)[number];

/** Cards per row and per page of each sheet size. */
export const QR_PAPERS: Record<QrPaperId, { columns: number; perPage: number }> = {
  'a4-6': { columns: 2, perPage: 6 },
  'a4-12': { columns: 3, perPage: 12 },
  tent: { columns: 1, perPage: 1 },
};

export const QR_TITLE_MAX = 40;
export const QR_LINE_MAX = 60;
export const QR_WIFI_MAX = 60;
export const QR_TEMPLATE_STORAGE_KEY = 'shopflow.tableQr.template';

export const qrTemplateSchema = z.object({
  paper: z.enum(QR_PAPER_IDS),
  title: z.string().max(QR_TITLE_MAX),
  line: z.string().max(QR_LINE_MAX),
  wifi: z.string().max(QR_WIFI_MAX),
  logo: z.boolean(),
  code: z.boolean(),
});
export type QrTemplate = z.infer<typeof qrTemplateSchema>;

export const EMPTY_QR_TEMPLATE: QrTemplate = {
  paper: 'a4-6',
  title: '',
  line: '',
  wifi: '',
  logo: true,
  code: true,
};

const storageKey = (branchId: string): string => `${QR_TEMPLATE_STORAGE_KEY}.${branchId}`;

/** The template this browser saved for the branch, or the defaults when none or unreadable. */
export function loadQrTemplate(branchId: string, defaults: QrTemplate): QrTemplate {
  const raw = window.localStorage.getItem(storageKey(branchId));
  if (raw === null) {
    return defaults;
  }
  try {
    const parsed = qrTemplateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : defaults;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return defaults;
    }
    throw error;
  }
}

export function saveQrTemplate(branchId: string, template: QrTemplate): void {
  window.localStorage.setItem(storageKey(branchId), JSON.stringify(template));
}

/** Splits the chosen tables into printed pages of the sheet size. */
export function paginate<T>(items: readonly T[], perPage: number): T[][] {
  const pages: T[][] = [];
  for (let start = 0; start < items.length; start += perPage) {
    pages.push(items.slice(start, start + perPage));
  }
  return pages;
}
