/** Lower case without Vietnamese marks, so "thu duc" finds "Thủ Đức". */
export function normalizeSearch(text: string): string {
  return text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}
