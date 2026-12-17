import { SellableLookup, type SellableItem } from '@/modules/catalog';

import { type PosWorld } from './pos-world';

/** The catalog seen by the POS in tests: every sellable exists in every branch of ORG_A. */
export class FakeSellable extends SellableLookup {
  constructor(private readonly world: PosWorld) {
    super();
  }

  find(organizationId: string, branchId: string, variantId: string): Promise<SellableItem | null> {
    if (this.world.organizationOf(branchId) !== organizationId) {
      return Promise.resolve(null);
    }
    const found = this.world.sellables.find((s) => s.variantId === variantId);
    return Promise.resolve(found ? structuredClone(found) : null);
  }
}
