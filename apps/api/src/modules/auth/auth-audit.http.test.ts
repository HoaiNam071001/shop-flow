import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { AUDIT_ACTIONS } from '@/modules/audit';
import {
  CASHIER_ID,
  CONFIG,
  LOCKED_ID,
  ORG_ID,
  PASSWORD,
  jumpForward,
  login,
  start,
} from '@/modules/auth/testing/auth-fixtures';

describe('audit trail', () => {
  it('when a user logs in then one auth.login row names the user as actor', async () => {
    const { server, auditRows } = await start();

    await login(server, 'cashier@example.com');

    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]).toMatchObject({
      organizationId: ORG_ID,
      actorId: CASHIER_ID,
      action: AUDIT_ACTIONS.AUTH_LOGIN,
      resourceId: CASHIER_ID,
    });
  });

  it('when the password is wrong for a real account then the failure is recorded without an actor', async () => {
    const { server, auditRows } = await start();

    await request(server)
      .post('/auth/login')
      .send({ email: 'cashier@example.com', password: 'wrong-password-123' });

    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]).toMatchObject({
      actorId: null,
      action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
      resourceId: CASHIER_ID,
    });
    expect(JSON.stringify(auditRows)).not.toContain('wrong-password-123');
  });

  it('when the email is unknown then nothing is recorded, because no organization is known', async () => {
    const { server, auditRows } = await start();

    await request(server)
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD });

    expect(auditRows).toEqual([]);
  });

  it('when a used refresh token is replayed after the grace window then the theft is recorded', async () => {
    const { server, auditRows } = await start();
    const session = await login(server, 'cashier@example.com');
    await request(server).post('/auth/refresh').send({ refreshToken: session.refreshToken });
    jumpForward(CONFIG.refreshReuseGraceSeconds + 1);

    await request(server).post('/auth/refresh').send({ refreshToken: session.refreshToken });

    expect(auditRows.map((row) => row.action)).toEqual([
      AUDIT_ACTIONS.AUTH_LOGIN,
      AUDIT_ACTIONS.AUTH_REFRESH_REUSE,
    ]);
    expect(auditRows[1]).toMatchObject({ actorId: CASHIER_ID, organizationId: ORG_ID });
  });

  it('when the password is correct for a locked account then login fails and is audited', async () => {
    const { server, auditRows } = await start();

    const response = await request(server)
      .post('/auth/login')
      .send({ email: 'locked@example.com', password: PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_INVALID_CREDENTIALS' } });
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]).toMatchObject({
      action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
      actorId: null,
      resourceId: LOCKED_ID,
      organizationId: ORG_ID,
    });
  });
});
