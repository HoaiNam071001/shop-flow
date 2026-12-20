import {
  type ModifierGroup,
  type OrderFlow,
  type PosTable,
  type ProductScope,
} from '@shopflow/contracts';

import { type SellableItem } from '@/modules/catalog';
import { nextTestId } from '@/modules/catalog/testing/test-ids';
import { type BranchInfo } from '@/modules/pos/orders.types';

export const ORG_A = '0198a000-0000-7000-8000-000000000001';
export const ORG_B = '0198a000-0000-7000-8000-000000000002';
/** Prices include VAT. */
export const BRANCH_HN = '0198b000-0000-7000-8000-000000000001';
/** Prices exclude VAT. */
export const BRANCH_SG = '0198b000-0000-7000-8000-000000000002';
export const BRANCH_OTHER_ORG = '0198b000-0000-7000-8000-000000000003';

export const LATTE = '0198c000-0000-7000-8000-000000000001';
export const TEA = '0198c000-0000-7000-8000-000000000002';
export const EXTRA_SHOT = '0198d000-0000-7000-8000-000000000001';
export const OAT_MILK = '0198d000-0000-7000-8000-000000000002';
export const ICE_LEVEL_LESS = '0198d000-0000-7000-8000-000000000003';

type WorldBranch = { organizationId: string; info: Omit<BranchInfo, 'orderFlow'> };
type WorldTable = PosTable & { organizationId: string };

const extras: ModifierGroup = {
  id: '0198e000-0000-7000-8000-000000000001',
  name: 'Thêm',
  isActive: true,
  sort: 0,
  minSelect: 0,
  maxSelect: 2,
  modifiers: [
    { id: EXTRA_SHOT, name: 'Thêm shot', priceDelta: 10_000, isActive: true, sort: 0 },
    { id: OAT_MILK, name: 'Sữa yến mạch', priceDelta: 8_000, isActive: true, sort: 1 },
  ],
};
const ice: ModifierGroup = {
  id: '0198e000-0000-7000-8000-000000000002',
  name: 'Đá',
  isActive: true,
  sort: 1,
  minSelect: 1,
  maxSelect: 1,
  modifiers: [{ id: ICE_LEVEL_LESS, name: 'Ít đá', priceDelta: 0, isActive: true, sort: 0 }],
};

/** The shared state behind the in-memory stores of one test app. */
export class PosWorld {
  readonly branches: WorldBranch[] = [
    {
      organizationId: ORG_A,
      info: { id: BRANCH_HN, code: 'HN01', timezone: 'Asia/Ho_Chi_Minh', pricesIncludeTax: true },
    },
    {
      organizationId: ORG_A,
      info: { id: BRANCH_SG, code: 'SG01', timezone: 'Asia/Ho_Chi_Minh', pricesIncludeTax: false },
    },
    {
      organizationId: ORG_B,
      info: {
        id: BRANCH_OTHER_ORG,
        code: 'X01',
        timezone: 'Asia/Ho_Chi_Minh',
        pricesIncludeTax: true,
      },
    },
  ];
  readonly tables: WorldTable[] = [];
  readonly orderFlows = new Map<string, OrderFlow>();
  readonly clientIds = new Map<string, string>();
  readonly saleScopes = new Map<string, ProductScope>();
  readonly sellables: SellableItem[] = [
    {
      variantId: LATTE,
      sku: 'LATTE-M',
      name: 'Latte (M)',
      unitPrice: 50_000,
      taxRateBps: 800,
      modifierGroups: [extras, ice],
    },
    {
      variantId: TEA,
      sku: 'TEA',
      name: 'Trà đào',
      unitPrice: 30_000,
      taxRateBps: 1000,
      modifierGroups: [],
    },
  ];

  nextId(): string {
    return nextTestId();
  }

  organizationOf(branchId: string): string | undefined {
    return this.branches.find((b) => b.info.id === branchId)?.organizationId;
  }
}
