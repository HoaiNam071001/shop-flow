import { type Branch } from '@shopflow/contracts';

export const id = crypto.randomUUID();
export const other = crypto.randomUUID();
export const branchId = crypto.randomUUID();
export const branch: Branch = {
  id: branchId,
  code: 'HN01',
  name: 'Hà Nội',
  timezone: 'Asia/Ho_Chi_Minh',
  pricesIncludeTax: true,
};
export const table = {
  id,
  branchId,
  zone: 'A',
  code: 'A01',
  seats: null,
  sort: 0,
  isActive: true,
  openOrderId: null,
  openOrderIds: [],
};
export const item = {
  id,
  variantId: id,
  name: 'Kem',
  sku: 'K',
  quantity: 1,
  unitPrice: 100,
  modifiers: [],
  lineTotal: 100,
  taxRateBps: 0,
  taxAmount: 0,
  note: null,
  status: 'pending',
  batch: null,
};
export const order = {
  mergedIntoId: null,
  splitFromId: null,
  id,
  branchId,
  code: 'D01',
  channel: 'dine_in',
  tableId: id,
  note: null,
  guestCount: null,
  status: 'draft',
  version: 1,
  pricesIncludeTax: true,
  subtotal: 100,
  total: 100,
  taxTotal: 0,
  createdAt: new Date().toISOString(),
  items: [item],
};
export const page = (items: unknown[]): { items: unknown[]; nextCursor: null } => ({
  items,
  nextCursor: null,
});
export const path = 'orders/' + id;
