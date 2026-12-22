/** Stable action names stored in `audit_logs.action`, written as `<resource>.<event>`. */
export const AUDIT_ACTIONS = {
  AUTH_LOGIN: 'auth.login',
  AUTH_LOGIN_FAILED: 'auth.login_failed',
  AUTH_REFRESH_REUSE: 'auth.refresh_reuse',
  /** A just-spent refresh token was replayed inside the grace window and got a new token. */
  AUTH_REFRESH_GRACE: 'auth.refresh_grace',
  ORDER_SENT: 'order.send',
  ORDER_STATUS_CHANGED: 'order.status_change',
  ORDER_CANCELLED: 'order.cancel',
  ORDER_TRANSFERRED: 'order.transfer',
  ORDER_MERGED: 'order.merge',
  ORDER_SPLIT: 'order.split',
  FLOOR_PLAN_UPDATED: 'floor_plan.update',
  TABLE_QR_ISSUED: 'table_qr.issue',
  TABLE_QR_SETTINGS_UPDATED: 'table_qr.settings_update',
  KITCHEN_STATION_CREATED: 'kitchen_station.create',
  KITCHEN_STATION_UPDATED: 'kitchen_station.update',
  KITCHEN_STATIONS_ARRANGED: 'kitchen_station.arrange',
  PRINTER_CREATED: 'printer.create',
  PRINTER_UPDATED: 'printer.update',
  PRINTER_DELETED: 'printer.delete',
  PAYMENT_METHOD_UPDATED: 'payment_method.update',
  PAYMENT_METHODS_ARRANGED: 'payment_method.arrange',
  PAYMENT_ROUNDING_UPDATED: 'payment_settings.update',
  BANK_ACCOUNT_CREATED: 'bank_account.create',
  BANK_ACCOUNT_UPDATED: 'bank_account.update',
  BANK_ACCOUNT_DELETED: 'bank_account.delete',
  BRANCH_CREATED: 'branch.create',
  BRANCH_UPDATED: 'branch.update',
  BRANCH_DEACTIVATED: 'branch.deactivate',
  BRANCH_ACTIVATED: 'branch.activate',
  STAFF_CREATED: 'staff.create',
  STAFF_UPDATED: 'staff.update',
  STAFF_LOCKED: 'staff.lock',
  STAFF_UNLOCKED: 'staff.unlock',
  STAFF_PASSWORD_RESET: 'staff.reset_password',
  ROLE_CREATED: 'role.create',
  ROLE_UPDATED: 'role.update',
  ROLE_DELETED: 'role.delete',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export const REDACTED_VALUE = '[REDACTED]';
export const TRUNCATED_VALUE = '[TRUNCATED]';
/** Keys whose values never reach the audit log, whatever the nesting. */
export const SENSITIVE_KEY_PATTERN = /password|secret|token|authorization|cookie|api[-_]?key/i;
/** Deeper structures are cut off, which also stops circular references. */
export const MAX_JSON_DEPTH = 8;
