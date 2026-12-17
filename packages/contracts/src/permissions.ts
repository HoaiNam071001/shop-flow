import { z } from 'zod';

export const PERMISSIONS = {
  MENU_VIEW: 'menu.view',
  TABLE_VIEW: 'table.view',
  ORDER_CREATE: 'order.create',
  ORDER_EDIT: 'order.edit',
  ORDER_SEND: 'order.send',
  ORDER_VOID: 'order.void',
  ORDER_DISCOUNT: 'order.discount',
  PAYMENT_TAKE: 'payment.take',
  PAYMENT_REFUND: 'payment.refund',
  SHIFT_OPEN_CLOSE: 'shift.open_close',
  KITCHEN_VIEW: 'kitchen.view',
  KITCHEN_UPDATE: 'kitchen.update',
  INVENTORY_VIEW: 'inventory.view',
  INVENTORY_ADJUST: 'inventory.adjust',
  INVENTORY_TRANSFER: 'inventory.transfer',
  CATALOG_MANAGE: 'catalog.manage',
  CATALOG_BRANCH_CREATE: 'catalog.branch_create',
  RECIPE_MANAGE: 'recipe.manage',
  PROMOTION_MANAGE: 'promotion.manage',
  LOYALTY_MANAGE: 'loyalty.manage',
  CUSTOMER_VIEW: 'customer.view',
  USER_MANAGE: 'user.manage',
  ROLE_MANAGE: 'role.manage',
  CONFIG_MANAGE: 'config.manage',
  BRANCH_MANAGE: 'branch.manage',
  REPORT_BRANCH_VIEW: 'report.branch.view',
  REPORT_PROFIT_VIEW: 'report.profit.view',
  REPORT_ORG_VIEW: 'report.org.view',
  AUDIT_VIEW: 'audit.view',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const permissionKeySchema = z.nativeEnum(PERMISSIONS);
