import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { CASHIER_ID, login, start } from '@/modules/auth/testing/auth-fixtures';

describe('authentication guard', () => {
  it('when there is no token then a protected route answers 401', async () => {
    const { server } = await start();

    const response = await request(server).get('/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('when the token is garbage then it answers AUTH_TOKEN_INVALID', async () => {
    const { server } = await start();

    const response = await request(server).get('/auth/me').set('Authorization', 'Bearer nope');

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_TOKEN_INVALID' } });
  });

  it('when the token is valid then /auth/me returns the caller', async () => {
    const { server } = await start();
    const session = await login(server, 'cashier@example.com');

    const response = await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: CASHIER_ID, email: 'cashier@example.com' });
  });

  it('when the account is locked after login then the old token stops working', async () => {
    const { server, store } = await start();
    const session = await login(server, 'cashier@example.com');
    store.lock(CASHIER_ID);

    const response = await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('when the route is public then no token is needed', async () => {
    const { server } = await start();

    const response = await request(server).get('/probe/open');

    expect(response.status).toBe(200);
  });
});

describe('permission guard', () => {
  it('when the caller lacks the permission then it answers 403', async () => {
    const { server } = await start();
    const session = await login(server, 'cashier@example.com');

    const response = await request(server)
      .get('/probe/void')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('when the caller has the permission then it answers 200', async () => {
    const { server } = await start();
    const session = await login(server, 'manager@example.com');

    const response = await request(server)
      .get('/probe/void')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
  });
});
