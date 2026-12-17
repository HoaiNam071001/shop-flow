import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { PASSWORD, jumpForward, login, start } from '@/modules/auth/testing/auth-fixtures';

import { LOGIN_RATE_LIMITS, REFRESH_RATE_LIMITS } from './auth.rate-limits';

const ACCOUNT_LIMIT = LOGIN_RATE_LIMITS.find((rule) => rule.name === 'login:account')?.limit ?? 0;
const ACCOUNT_WINDOW =
  LOGIN_RATE_LIMITS.find((rule) => rule.name === 'login:account')?.windowSeconds ?? 0;
const REFRESH_LIMIT = REFRESH_RATE_LIMITS[0]?.limit ?? 0;

const guess = (server: Parameters<typeof request>[0], email: string, password = 'wrong-guess-1') =>
  request(server).post('/auth/login').send({ email, password });

describe('login rate limiting', () => {
  it('when one account is guessed too often then it answers 429 RATE_LIMITED with Retry-After', async () => {
    const { server } = await start();
    for (let attempt = 0; attempt < ACCOUNT_LIMIT; attempt += 1) {
      expect((await guess(server, 'cashier@example.com')).status).toBe(401);
    }

    const blocked = await guess(server, 'cashier@example.com', PASSWORD);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('when one account is blocked then other accounts can still sign in', async () => {
    const { server } = await start();
    for (let attempt = 0; attempt <= ACCOUNT_LIMIT; attempt += 1) {
      await guess(server, 'cashier@example.com');
    }

    await expect(login(server, 'manager@example.com')).resolves.toBeDefined();
  });

  it('when the email differs only by case or spaces then it counts as the same account', async () => {
    const { server } = await start();
    for (let attempt = 0; attempt < ACCOUNT_LIMIT; attempt += 1) {
      await guess(server, attempt % 2 === 0 ? 'Cashier@Example.com' : ' cashier@example.com ');
    }

    const blocked = await guess(server, 'cashier@example.com', PASSWORD);

    expect(blocked.status).toBe(429);
  });

  it('when the window has passed then the account can sign in again', async () => {
    const { server } = await start();
    for (let attempt = 0; attempt <= ACCOUNT_LIMIT; attempt += 1) {
      await guess(server, 'cashier@example.com');
    }
    jumpForward(ACCOUNT_WINDOW + 1);

    const response = await guess(server, 'cashier@example.com', PASSWORD);

    expect(response.status).toBe(200);
  });
});

describe('refresh rate limiting', () => {
  it('when refresh is called too often then it answers 429 RATE_LIMITED', async () => {
    const { server } = await start();
    for (let attempt = 0; attempt < REFRESH_LIMIT; attempt += 1) {
      await request(server).post('/auth/refresh').send({ refreshToken: 'not-a-real-token' });
    }

    const blocked = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: 'not-a-real-token' });

    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ error: { code: 'RATE_LIMITED' } });
  });
});
