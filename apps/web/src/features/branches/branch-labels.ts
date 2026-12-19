import { type BranchTimezone, type OpeningSlot } from '@shopflow/contracts';

import { t, tf, type MessageKey } from '@/i18n';

/** Days, Monday first, matching `openingHours`: the name and the form path of each. */
export const DAYS = [
  { index: 0, label: 'branches.day.0', path: 'openingHours.0' },
  { index: 1, label: 'branches.day.1', path: 'openingHours.1' },
  { index: 2, label: 'branches.day.2', path: 'openingHours.2' },
  { index: 3, label: 'branches.day.3', path: 'openingHours.3' },
  { index: 4, label: 'branches.day.4', path: 'openingHours.4' },
  { index: 5, label: 'branches.day.5', path: 'openingHours.5' },
  { index: 6, label: 'branches.day.6', path: 'openingHours.6' },
] as const satisfies readonly { index: number; label: MessageKey; path: string }[];

export type Day = (typeof DAYS)[number];

export const timezoneOption = (zone: BranchTimezone): string => t(`branches.tz.${zone}`);

/** Short name in the table: "Giờ Việt Nam" for the home zone, the IANA name otherwise. */
export const timezoneShort = (zone: string): string =>
  zone === 'Asia/Ho_Chi_Minh' ? t('branches.tz.short.Asia/Ho_Chi_Minh') : zone;

export const slotText = (slot: OpeningSlot): string => `${slot.opens}–${slot.closes}`;

export const countText = (count: number): string => tf('branches.count', { count });
