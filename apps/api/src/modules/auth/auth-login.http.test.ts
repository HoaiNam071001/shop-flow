import { PERMISSIONS } from '@shopflow/contracts';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { BRANCH_ID, CONFIG, PASSWORD, login, start } from '@/modules/auth/testing/auth-fixtures';

describe('POST /auth/login', () => {
  it('when credentials are correct then it returns tokens and the user without permissions', async () => {
    const { server } = await start();

    const session = await login(server, 'cashier@example.com');

    expect(session.expiresIn).toBe(CONFIG.accessTtlSeconds);
    expect(session.user.grants).toEqual([{ roleKey: 'staff', branchId: BRANCH_ID }]);
    expect(JSON.stringify(session.user)).not.toContain(PERMISSIONS.ORDER_CREATE);
  });

  it.each([
    ['the password is wrong', 'cashier@example.com', 'wrong-password-123'],
    ['the email is unknown', 'nobody@example.com', PASSWORD],
    ['the account is locked', 'locked@example.com', PASSWORD],
  ])(
    'when %s then it answers with the same invalid-credentials error',
    async (_case, email, password) => {
      const { server } = await start();

      const response = await request(server).post('/auth/login').send({ email, password });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ error: { code: 'AUTH_INVALID_CREDENTIALS' } });
    },
  );

  it('when the body has an unknown field then it is rejected as invalid', async () => {
    const { server } = await start();

    const response = await request(server)
      .post('/auth/login')
      .send({ email: 'cashier@example.com', password: PASSWORD, admin: true });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });
});
