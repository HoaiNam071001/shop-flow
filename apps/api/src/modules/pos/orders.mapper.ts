import { type Order } from '@shopflow/contracts';

import { type OrderRecord } from './orders.types';

/** The public view of an order: internal fields stay server-side. */
export function toOrder(record: OrderRecord): Order {
  const { organizationId: _organizationId, lastBatch: _lastBatch, ...order } = record;
  return order;
}
