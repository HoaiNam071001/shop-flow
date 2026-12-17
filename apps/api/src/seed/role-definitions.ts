import { PERMISSIONS, type PermissionKey } from '@shopflow/contracts';

export type RoleDefinition = {
  key: string;
  name: string;
  /** Role keys whose permissions this role also gets (docs/01-roles-permissions.md, section 1). */
  inherits: readonly string[];
  /** Permissions this role adds on top of what it inherits. */
  permissions: readonly PermissionKey[];
};

/**
 * Default roles, as data. Adding or changing a role is a row here, not a code branch.
 *
 * A permission marked "conditional" in the matrix (for example `order.discount` for a cashier) is
 * granted here; the limit itself (discount cap, own-shift reports, branch scope) is enforced by
 * the service that owns the action.
 *
 * `catalog.branch_create` is owner-only for now: the branch-manager draft flow arrives in V2.
 */
export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  {
    key: 'waiter',
    name: 'Phục vụ',
    inherits: [],
    permissions: [
      PERMISSIONS.MENU_VIEW,
      PERMISSIONS.TABLE_VIEW,
      PERMISSIONS.ORDER_CREATE,
      PERMISSIONS.ORDER_EDIT,
      PERMISSIONS.ORDER_SEND,
    ],
  },
  {
    key: 'cashier',
    name: 'Thu ngân',
    inherits: ['waiter'],
    permissions: [
      PERMISSIONS.ORDER_DISCOUNT,
      PERMISSIONS.PAYMENT_TAKE,
      PERMISSIONS.SHIFT_OPEN_CLOSE,
      PERMISSIONS.CUSTOMER_VIEW,
      PERMISSIONS.REPORT_BRANCH_VIEW,
    ],
  },
  {
    key: 'kitchen',
    name: 'Chế biến',
    inherits: [],
    permissions: [
      PERMISSIONS.MENU_VIEW,
      PERMISSIONS.KITCHEN_VIEW,
      PERMISSIONS.KITCHEN_UPDATE,
      PERMISSIONS.INVENTORY_VIEW,
    ],
  },
  {
    key: 'stock_keeper',
    name: 'Thủ kho',
    inherits: [],
    permissions: [
      PERMISSIONS.MENU_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.INVENTORY_ADJUST,
      PERMISSIONS.INVENTORY_TRANSFER,
      PERMISSIONS.REPORT_BRANCH_VIEW,
    ],
  },
  {
    key: 'branch_manager',
    name: 'Quản lý chi nhánh',
    inherits: ['cashier', 'stock_keeper'],
    permissions: [
      PERMISSIONS.ORDER_VOID,
      PERMISSIONS.BRANCH_MANAGE,
      PERMISSIONS.PAYMENT_REFUND,
      PERMISSIONS.KITCHEN_VIEW,
      PERMISSIONS.KITCHEN_UPDATE,
      PERMISSIONS.CATALOG_MANAGE,
      PERMISSIONS.PROMOTION_MANAGE,
      PERMISSIONS.CONFIG_MANAGE,
      PERMISSIONS.REPORT_PROFIT_VIEW,
      PERMISSIONS.AUDIT_VIEW,
    ],
  },
  {
    key: 'owner',
    name: 'Chủ / Admin',
    inherits: ['branch_manager'],
    permissions: [
      PERMISSIONS.CATALOG_BRANCH_CREATE,
      PERMISSIONS.RECIPE_MANAGE,
      PERMISSIONS.LOYALTY_MANAGE,
      PERMISSIONS.USER_MANAGE,
      PERMISSIONS.ROLE_MANAGE,
      PERMISSIONS.REPORT_ORG_VIEW,
    ],
  },
];

/** The role the bootstrap account receives. It must be organization-wide. */
export const OWNER_ROLE_KEY = 'owner';
