import { type ModifierGroup } from '@shopflow/contracts';

/** What another module needs to sell one variant at one branch, priced at that moment. */
export type SellableItem = {
  variantId: string;
  sku: string;
  /** Product name with the variant's option labels: `Trà đào (M)`. */
  name: string;
  /** Price after the branch's price books, without modifiers. */
  unitPrice: number;
  taxRateBps: number;
  /** Modifier groups linked to the product, in display order. */
  modifierGroups: ModifierGroup[];
};

/** The catalog's selling view. Returns null for inactive variants, products outside the
 * branch's sale scope, products off sale, or variants belonging to another organization. */
export abstract class SellableLookup {
  abstract find(
    organizationId: string,
    branchId: string,
    variantId: string,
  ): Promise<SellableItem | null>;
}
