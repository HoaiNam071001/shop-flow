import { type Server } from 'node:http';

import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { PERMISSIONS, type LoginResponse } from '@shopflow/contracts';
import request from 'supertest';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import {
  AUDIT_ACTIONS,
  AuditRepository,
  AuditService,
  type AuditRow,
  type AuditStore,
} from '@/modules/audit';

import { AUTH_CONFIG, type AuthConfig } from './auth.config';
import { AuthController } from './auth.controller';
import { Public, RequirePermission } from './auth.decorators';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';
import {
  type AuthContext,
  type AuthStore,
  type LoginUser,
  type NewRefreshToken,
  type StoredRefreshToken,
} from './auth.types';
import { JwtAuthGuard } from './jwt-auth.guard';
import { PasswordService } from './password.service';
import { PermissionsGuard } from './permissions.guard';
import { SessionService } from './session.service';
import { TokenService } from './token.service';

const PASSWORD = 'correct-horse-battery';
const ORG_ID = '0198a000-0000-7000-8000-000000000001';
const BRANCH_ID = '0198a000-0000-7000-8000-0000000000b1';
const CASHIER_ID = '0198a000-0000-7000-8000-0000000000c1';
const MANAGER_ID = '0198a000-0000-7000-8000-0000000000c2';
const LOCKED_ID = '0198a000-0000-7000-8000-0000000000c3';

const CONFIG: AuthConfig = {
  accessSecret: 'test-secret-that-is-at-least-32-chars-long',
  accessTtlSeconds: 900,
  refreshTtlSeconds: 3600,
};

type Account = { user: LoginUser; context: AuthContext };

type AccountSpec = {
  id: string;
  email: string;
  permissions: AuthContext['grants'][number]['permissions'];
  status?: LoginUser['status'];
};

function account(spec: AccountSpec): Account {
  return {
    user: {
      id: spec.id,
      organizationId: ORG_ID,
      passwordHash,
      status: spec.status ?? 'active',
    },
    context: {
      userId: spec.id,
      organizationId: ORG_ID,
      email: spec.email,
      displayName: spec.email,
      grants: [{ roleKey: 'staff', branchId: BRANCH_ID, permissions: spec.permissions }],
    },
  };
}

/** In-memory stand-in for the database. The only boundary faked in these tests. */
class MemoryStore implements AuthStore {
  private readonly tokens = new Map<string, StoredRefreshToken>();
  private sequence = 0;

  constructor(private readonly accounts: Account[]) {}

  findActiveUserByEmail(email: string): Promise<LoginUser | null> {
    const found = this.accounts.find((entry) => entry.context.email === email.toLowerCase());
    return Promise.resolve(found?.user ?? null);
  }

  findContext(userId: string): Promise<AuthContext | null> {
    const found = this.accounts.find((entry) => entry.user.id === userId);
    return Promise.resolve(found?.user.status === 'active' ? found.context : null);
  }

  /** Simulates an admin locking the account after the caller already logged in. */
  lock(userId: string): void {
    const found = this.accounts.find((entry) => entry.user.id === userId);
    if (found) {
      found.user.status = 'locked';
    }
  }

  createRefreshToken(token: NewRefreshToken): Promise<void> {
    this.sequence += 1;
    this.tokens.set(token.tokenHash, {
      ...token,
      id: `token-${String(this.sequence)}`,
      organizationId: ORG_ID,
      revokedAt: null,
    });
    return Promise.resolve();
  }

  findRefreshTokenByHash(tokenHash: string): Promise<StoredRefreshToken | null> {
    return Promise.resolve(this.tokens.get(tokenHash) ?? null);
  }

  async rotateRefreshToken(oldId: string, next: NewRefreshToken): Promise<boolean> {
    const old = [...this.tokens.values()].find((token) => token.id === oldId);
    if (!old || old.revokedAt) {
      return false;
    }
    old.revokedAt = new Date();
    await this.createRefreshToken(next);
    return true;
  }

  revokeFamily(familyId: string): Promise<void> {
    for (const token of this.tokens.values()) {
      if (token.familyId === familyId && !token.revokedAt) {
        token.revokedAt = new Date();
      }
    }
    return Promise.resolve();
  }
}

@Controller('probe')
class ProbeController {
  @Public()
  @Get('open')
  open(): { ok: true } {
    return { ok: true };
  }

  @RequirePermission(PERMISSIONS.ORDER_VOID)
  @Get('void')
  voidOrder(): { ok: true } {
    return { ok: true };
  }
}

let app: INestApplication | undefined;
let tokens: TokenService;
let store: MemoryStore;
let auditRows: AuditRow[] = [];
let passwordHash = '';

async function start(): Promise<Server> {
  auditRows = [];
  const auditStore: AuditStore = {
    insert: (row) => {
      auditRows.push(row);
      return Promise.resolve();
    },
  };
  store = new MemoryStore([
    account({
      id: CASHIER_ID,
      email: 'cashier@example.com',
      permissions: [PERMISSIONS.ORDER_CREATE],
    }),
    account({
      id: MANAGER_ID,
      email: 'manager@example.com',
      permissions: [PERMISSIONS.ORDER_VOID],
    }),
    account({ id: LOCKED_ID, email: 'locked@example.com', permissions: [], status: 'locked' }),
  ]);
  const moduleRef = await Test.createTestingModule({
    imports: [JwtModule.register({})],
    controllers: [AuthController, ProbeController],
    providers: [
      { provide: AUTH_CONFIG, useValue: CONFIG },
      { provide: AuthRepository, useValue: store },
      { provide: AuditRepository, useValue: auditStore },
      AuditService,
      PasswordService,
      TokenService,
      SessionService,
      AuthService,
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  }).compile();
  tokens = moduleRef.get(TokenService);
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  return app.getHttpServer() as Server;
}

async function login(server: Server, email: string, password = PASSWORD): Promise<LoginResponse> {
  const response = await request(server).post('/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return response.body as LoginResponse;
}

beforeAll(async () => {
  passwordHash = await new PasswordService().hash(PASSWORD);
});

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('POST /auth/login', () => {
  it('when credentials are correct then it returns tokens and the user without permissions', async () => {
    const server = await start();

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
      const server = await start();

      const response = await request(server).post('/auth/login').send({ email, password });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({ error: { code: 'AUTH_INVALID_CREDENTIALS' } });
    },
  );

  it('when the body has an unknown field then it is rejected as invalid', async () => {
    const server = await start();

    const response = await request(server)
      .post('/auth/login')
      .send({ email: 'cashier@example.com', password: PASSWORD, admin: true });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });
});

describe('authentication guard', () => {
  it('when there is no token then a protected route answers 401', async () => {
    const server = await start();

    const response = await request(server).get('/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('when the token is garbage then it answers AUTH_TOKEN_INVALID', async () => {
    const server = await start();

    const response = await request(server).get('/auth/me').set('Authorization', 'Bearer nope');

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_TOKEN_INVALID' } });
  });

  it('when the token is valid then /auth/me returns the caller', async () => {
    const server = await start();
    const session = await login(server, 'cashier@example.com');

    const response = await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: CASHIER_ID, email: 'cashier@example.com' });
  });

  it('when the account is locked after login then the old token stops working', async () => {
    const server = await start();
    const session = await login(server, 'cashier@example.com');
    store.lock(CASHIER_ID);

    const response = await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('when the route is public then no token is needed', async () => {
    const server = await start();

    const response = await request(server).get('/probe/open');

    expect(response.status).toBe(200);
  });
});

describe('permission guard', () => {
  it('when the caller lacks the permission then it answers 403', async () => {
    const server = await start();
    const session = await login(server, 'cashier@example.com');

    const response = await request(server)
      .get('/probe/void')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('when the caller has the permission then it answers 200', async () => {
    const server = await start();
    const session = await login(server, 'manager@example.com');

    const response = await request(server)
      .get('/probe/void')
      .set('Authorization', `Bearer ${session.accessToken}`);

    expect(response.status).toBe(200);
  });
});

describe('audit trail', () => {
  it('when a user logs in then one auth.login row names the user as actor', async () => {
    const server = await start();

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
    const server = await start();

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
    const server = await start();

    await request(server)
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD });

    expect(auditRows).toEqual([]);
  });

  it('when a used refresh token is replayed then the theft is recorded', async () => {
    const server = await start();
    const session = await login(server, 'cashier@example.com');
    await request(server).post('/auth/refresh').send({ refreshToken: session.refreshToken });

    await request(server).post('/auth/refresh').send({ refreshToken: session.refreshToken });

    expect(auditRows.map((row) => row.action)).toEqual([
      AUDIT_ACTIONS.AUTH_LOGIN,
      AUDIT_ACTIONS.AUTH_REFRESH_REUSE,
    ]);
    expect(auditRows[1]).toMatchObject({ actorId: CASHIER_ID, organizationId: ORG_ID });
  });
});

describe('refresh tokens', () => {
  it('when a refresh token is used then it returns a new pair and rotates the token', async () => {
    const server = await start();
    const session = await login(server, 'cashier@example.com');

    const response = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });

    expect(response.status).toBe(200);
    const body = response.body as LoginResponse;
    expect(body.refreshToken).not.toBe(session.refreshToken);
    expect(body.accessToken).not.toBe('');
  });

  it('when a used refresh token is replayed then the whole login chain is revoked', async () => {
    const server = await start();
    const session = await login(server, 'cashier@example.com');
    const rotated = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    const newer = (rotated.body as LoginResponse).refreshToken;

    const replay = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    const afterReplay = await request(server).post('/auth/refresh').send({ refreshToken: newer });

    expect(replay.status).toBe(401);
    expect(replay.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
    expect(afterReplay.body).toMatchObject({ error: { code: 'AUTH_TOKEN_REVOKED' } });
  });

  it('when the refresh token is unknown then it answers AUTH_TOKEN_INVALID', async () => {
    const server = await start();

    const response = await request(server)
      .post('/auth/refresh')
      .send({ refreshToken: 'not-a-real-token' });

    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTH_TOKEN_INVALID' } });
  });

  it('when the refresh token is expired then it answers AUTH_TOKEN_EXPIRED', async () => {
    const server = await start();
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
    const server = await start();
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
});
