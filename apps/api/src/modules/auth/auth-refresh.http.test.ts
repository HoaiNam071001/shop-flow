import { refreshResponseSchema } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { AUDIT_ACTIONS } from '@/modules/audit';
import { CASHIER_ID, ORG_ID, login, start } from '@/modules/auth/testing/auth-fixtures';

describe('refresh tokens', () => {
  it('when a refresh token is used then it returns a new pair and rotates the token', async () => {
    const { server } = await start();
    const session = await login(server, 'cashier@example.com');

    const response = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });

    expect(response.status).toBe(200);
    const body = refreshResponseSchema.parse(response.body);
    expect(body.refreshToken).not.toBe(session.refreshToken);
    expect(body.accessToken).not.toBe('');
  });

  it('when a used refresh token is replayed then the whole login chain is revoked', async () => {
    const { server } = await start();
    const session = await login(server, 'cashier@example.com');
    const rotated = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    const newer = refreshResponseSchema.parse(rotated.body).refreshToken;

    const replay = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    const afterReplay = await request(server).post('/auth/refresh').send({ refreshToken: newer });

    expect(replay.status).toBe(401);
    expect(replay.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
    expect(afterReplay.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
  });

  it('when the refresh token is unknown then it answers AUTH_TOKEN_INVALID', async () => {
    const { server } = await start();

    const response = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: 'not-a-real-token' });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_TOKEN_INVALID' } });
  });

  it('when the refresh token is expired then it answers AUTH_TOKEN_EXPIRED', async () => {
    const { server, store, tokens } = await start();
    const issued = tokens.createRefreshToken();
    await store.createRefreshToken({
      userId: CASHIER_ID,
      familyId: ORG_ID,
      tokenHash: issued.hash,
      expiresAt: new Date(Date.now() - 1000),
    });

    const response = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: issued.token });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_TOKEN_EXPIRED' } });
  });

  it('when the user logs out then the refresh token no longer works', async () => {
    const { server } = await start();
    const session = await login(server, 'cashier@example.com');

    const logout = await request(server)
      .post('/auth/logout')
      .send({ refreshToken: session.refreshToken });
    const refresh = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });

    expect(logout.status).toBe(204);
    expect(refresh.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
  });

  it('when two requests refresh the same token concurrently then one succeeds and reuse revokes the family', async () => {
    const { server, store, auditRows } = await start();
    const session = await login(server, 'cashier@example.com');
    const refresh = (refreshToken: string) =>
      request(server).post('/auth/refresh').send({ refreshToken });
    store.synchronizeNextTwoRotations();

    const [first, second] = await Promise.all([
      refresh(session.refreshToken),
      refresh(session.refreshToken),
    ]);
    const [winner, loser] = first.status === 200 ? [first, second] : [second, first];

    expect(winner.status).toBe(200);
    expect(loser.status).toBe(401);
    expect(loser.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
    expect(auditRows.map((row) => row.action)).toEqual([
      AUDIT_ACTIONS.AUTH_LOGIN,
      AUDIT_ACTIONS.AUTH_REFRESH_REUSE,
    ]);

    const rotated = refreshResponseSchema.parse(winner.body);
    expect(rotated.refreshToken).not.toBe(session.refreshToken);
    const retry = await refresh(rotated.refreshToken);
    expect(retry.status).toBe(401);
    expect(retry.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
  });
});
