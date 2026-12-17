import {
  type Order,
  type OrderChannel,
  type OrderItem,
  type OrderItemModifier,
  type OrderStatus,
} from '@shopflow/contracts';

/** An order as stored, with the fields the API does not return. */
export type OrderRecord = Order & { organizationId: string; lastBatch: number };

export type BranchInfo = { id: string; code: string; timezone: string; pricesIncludeTax: boolean };

export type NewOrder = {
  organizationId: string;
  branch: BranchInfo;
  /** Branch-local business day, `YYYYMMDD`. */
  day: string;
  channel: OrderChannel;
  tableId: string | null;
  guestCount: number | null;
  note: string | null;
  clientId: string | null;
  createdById: string;
};

export type NewOrderItem = Omit<OrderItem, 'id'> & { modifiers: OrderItemModifier[]; sort: number };

export type ItemPatch = Pick<
  OrderItem,
  'id' | 'quantity' | 'note' | 'lineTotal' | 'taxAmount' | 'status' | 'batch'
>;

/** Everything one command changes, written together with the version check. */
export type OrderChange = {
  expectedVersion: number;
  order: {
    subtotal: number;
    taxTotal: number;
    total: number;
    status?: OrderStatus;
    guestCount?: number | null;
    note?: string | null;
    lastBatch?: number;
    cancelReason?: string;
  };
  createItems: NewOrderItem[];
  updateItems: ItemPatch[];
  deleteItemIds: string[];
};

export type OrderPageRequest = {
  branchId: string;
  status?: OrderStatus;
  tableId?: string;
  after?: string;
  take: number;
};

/** Thrown by `create` when the table already has an open order. */
export class TableBusyError extends Error {
  constructor(readonly openOrderId: string) {
    super('The table already has an open order');
    this.name = 'TableBusyError';
  }
}

/**
 * Orders of one organization. A row of another organization is simply not found.
 * `apply` writes a change only if the order is still at `expectedVersion`, and returns null if not.
 */
export abstract class OrderStore {
  abstract branch(organizationId: string, branchId: string): Promise<BranchInfo | null>;
  abstract tableIsUsable(
    organizationId: string,
    branchId: string,
    tableId: string,
  ): Promise<boolean>;
  abstract find(organizationId: string, id: string): Promise<OrderRecord | null>;
  abstract findByClientId(branchId: string, clientId: string): Promise<OrderRecord | null>;
  abstract list(organizationId: string, page: OrderPageRequest): Promise<OrderRecord[]>;
  abstract create(input: NewOrder): Promise<OrderRecord>;
  abstract apply(
    organizationId: string,
    id: string,
    change: OrderChange,
  ): Promise<OrderRecord | null>;
}
