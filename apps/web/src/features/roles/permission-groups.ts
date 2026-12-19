import { PERMISSIONS, type PermissionKey } from '@shopflow/contracts';

import { type MessageKey } from '@/i18n';

export type PermissionRow = { key: PermissionKey; label: MessageKey };
export type PermissionGroup = { label: MessageKey; permissions: readonly PermissionRow[] };

/** How A41 groups and names the permissions. The keys are the real ones of the contracts. */
export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    label: 'roles.group.sales',
    permissions: [
      { key: PERMISSIONS.MENU_VIEW, label: 'roles.perm.menu.view' },
      { key: PERMISSIONS.TABLE_VIEW, label: 'roles.perm.table.view' },
      { key: PERMISSIONS.ORDER_CREATE, label: 'roles.perm.order.create' },
      { key: PERMISSIONS.ORDER_EDIT, label: 'roles.perm.order.edit' },
      { key: PERMISSIONS.ORDER_SEND, label: 'roles.perm.order.send' },
      { key: PERMISSIONS.ORDER_VOID, label: 'roles.perm.order.void' },
      { key: PERMISSIONS.ORDER_DISCOUNT, label: 'roles.perm.order.discount' },
      { key: PERMISSIONS.PAYMENT_TAKE, label: 'roles.perm.payment.take' },
      { key: PERMISSIONS.PAYMENT_REFUND, label: 'roles.perm.payment.refund' },
      { key: PERMISSIONS.SHIFT_OPEN_CLOSE, label: 'roles.perm.shift.open_close' },
    ],
  },
  {
    label: 'roles.group.kitchen',
    permissions: [
      { key: PERMISSIONS.KITCHEN_VIEW, label: 'roles.perm.kitchen.view' },
      { key: PERMISSIONS.KITCHEN_UPDATE, label: 'roles.perm.kitchen.update' },
    ],
  },
  {
    label: 'roles.group.stock',
    permissions: [
      { key: PERMISSIONS.INVENTORY_VIEW, label: 'roles.perm.inventory.view' },
      { key: PERMISSIONS.INVENTORY_ADJUST, label: 'roles.perm.inventory.adjust' },
      { key: PERMISSIONS.INVENTORY_TRANSFER, label: 'roles.perm.inventory.transfer' },
    ],
  },
  {
    label: 'roles.group.catalog',
    permissions: [
      { key: PERMISSIONS.CATALOG_MANAGE, label: 'roles.perm.catalog.manage' },
      { key: PERMISSIONS.CATALOG_BRANCH_CREATE, label: 'roles.perm.catalog.branch_create' },
      { key: PERMISSIONS.RECIPE_MANAGE, label: 'roles.perm.recipe.manage' },
    ],
  },
  {
    label: 'roles.group.marketing',
    permissions: [
      { key: PERMISSIONS.PROMOTION_MANAGE, label: 'roles.perm.promotion.manage' },
      { key: PERMISSIONS.LOYALTY_MANAGE, label: 'roles.perm.loyalty.manage' },
      { key: PERMISSIONS.CUSTOMER_VIEW, label: 'roles.perm.customer.view' },
    ],
  },
  {
    label: 'roles.group.admin',
    permissions: [
      { key: PERMISSIONS.USER_MANAGE, label: 'roles.perm.user.manage' },
      { key: PERMISSIONS.ROLE_MANAGE, label: 'roles.perm.role.manage' },
      { key: PERMISSIONS.CONFIG_MANAGE, label: 'roles.perm.config.manage' },
      { key: PERMISSIONS.BRANCH_MANAGE, label: 'roles.perm.branch.manage' },
    ],
  },
  {
    label: 'roles.group.reports',
    permissions: [
      { key: PERMISSIONS.REPORT_BRANCH_VIEW, label: 'roles.perm.report.branch.view' },
      { key: PERMISSIONS.REPORT_PROFIT_VIEW, label: 'roles.perm.report.profit.view' },
      { key: PERMISSIONS.REPORT_ORG_VIEW, label: 'roles.perm.report.org.view' },
      { key: PERMISSIONS.AUDIT_VIEW, label: 'roles.perm.audit.view' },
    ],
  },
];
