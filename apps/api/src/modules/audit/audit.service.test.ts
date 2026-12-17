import { describe, expect, it } from 'vitest';

import { AUDIT_ACTIONS, REDACTED_VALUE } from './audit.constants';
import { AuditService } from './audit.service';
import { type AuditRow, type AuditStore } from './audit.types';

class RecordingStore implements AuditStore {
  readonly rows: AuditRow[] = [];

  insert(row: AuditRow): Promise<void> {
    this.rows.push(row);
    return Promise.resolve();
  }
}

const ORG_ID = '0198a000-0000-7000-8000-000000000001';

describe('AuditService.record', () => {
  it('when optional fields are missing then they are stored as null', async () => {
    const store = new RecordingStore();

    await new AuditService(store).record({
      organizationId: ORG_ID,
      action: AUDIT_ACTIONS.AUTH_LOGIN,
      resourceType: 'user',
    });

    expect(store.rows).toEqual([
      {
        organizationId: ORG_ID,
        branchId: null,
        actorId: null,
        approvedById: null,
        action: 'auth.login',
        resourceType: 'user',
        resourceId: null,
        before: undefined,
        after: undefined,
        requestId: null,
      },
    ]);
  });

  it('when before or after hold secrets then they are redacted before storing', async () => {
    const store = new RecordingStore();

    await new AuditService(store).record({
      organizationId: ORG_ID,
      action: AUDIT_ACTIONS.AUTH_LOGIN,
      resourceType: 'user',
      before: { passwordHash: 'old-hash' },
      after: { passwordHash: 'new-hash', displayName: 'An' },
    });

    expect(store.rows[0]?.before).toEqual({ passwordHash: REDACTED_VALUE });
    expect(store.rows[0]?.after).toEqual({ passwordHash: REDACTED_VALUE, displayName: 'An' });
  });
});
