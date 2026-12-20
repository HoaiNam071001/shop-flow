import { Injectable } from '@nestjs/common';
import {
  PERMISSIONS,
  type PermissionKey,
  type TableQrIssued,
  type TableQrPage,
  type TableQrQuery,
  type TableQrSettings,
} from '@shopflow/contracts';

import { AUDIT_ACTIONS, AuditService } from '@/modules/audit';
import { branchScopeFor, isBranchInScope, type AuthContext } from '@/modules/auth';

import { notFound } from './order-errors';
import { newTableQrToken } from './table-qr-token';
import { TableQrStore } from './table-qr.types';

@Injectable()
export class TableQrService {
  constructor(
    private readonly store: TableQrStore,
    private readonly audit: AuditService,
  ) {}

  async list(auth: AuthContext, branchId: string, query: TableQrQuery): Promise<TableQrPage> {
    const enabled = await this.enabled(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    const rows = await this.store.list(auth.organizationId, branchId, {
      after: query.cursor,
      take: query.limit + 1,
    });
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { enabled, items, nextCursor: rows.length > query.limit && last ? last.id : null };
  }

  /** Issues the table's first token or replaces it: the QR printed earlier stops working. */
  async issue(auth: AuthContext, branchId: string, id: string): Promise<TableQrIssued> {
    await this.enabled(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    const token = newTableQrToken();
    const issued = await this.store.issue(auth.organizationId, branchId, id, token);
    if (!issued) {
      throw notFound('Table');
    }
    await this.audit.record({
      organizationId: auth.organizationId,
      branchId,
      actorId: auth.userId,
      action: AUDIT_ACTIONS.TABLE_QR_ISSUED,
      resourceType: 'table',
      resourceId: id,
      before: { hasQr: issued.hadToken },
      after: { hasQr: true },
    });
    return { id, token };
  }

  async setEnabled(
    auth: AuthContext,
    branchId: string,
    { enabled }: TableQrSettings,
  ): Promise<TableQrSettings> {
    const before = await this.enabled(auth, branchId, PERMISSIONS.BRANCH_MANAGE);
    await this.store.setEnabled(auth.organizationId, branchId, enabled);
    await this.audit.record({
      organizationId: auth.organizationId,
      branchId,
      actorId: auth.userId,
      action: AUDIT_ACTIONS.TABLE_QR_SETTINGS_UPDATED,
      resourceType: 'branch',
      resourceId: branchId,
      before: { qrOrderingEnabled: before },
      after: { qrOrderingEnabled: enabled },
    });
    return { enabled };
  }

  /** A branch outside the caller's scope, or of another organization, is "not found". */
  private async enabled(
    auth: AuthContext,
    branchId: string,
    permission: PermissionKey,
  ): Promise<boolean> {
    if (!isBranchInScope(branchScopeFor(auth, permission), branchId)) {
      throw notFound('Branch');
    }
    const enabled = await this.store.isEnabled(auth.organizationId, branchId);
    if (enabled === null) {
      throw notFound('Branch');
    }
    return enabled;
  }
}
