export const ORDER_NUMBER_DIGITS = 4;

/** The branch-local calendar day of `at`, as `YYYYMMDD` (orders are numbered per local day). */
export function businessDay(at: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const part = (type: string): string => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}${part('month')}${part('day')}`;
}

/** `HN01-20261216-0042`: branch code, local day, daily number. */
export function orderCode(branchCode: string, day: string, sequence: number): string {
  return `${branchCode}-${day}-${String(sequence).padStart(ORDER_NUMBER_DIGITS, '0')}`;
}
