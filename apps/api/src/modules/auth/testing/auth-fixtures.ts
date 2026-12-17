import { Server } from 'node:http';

import { Controller, Get, HttpStatus, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { PERMISSIONS, loginResponseSchema, type LoginResponse } from '@shopflow/contracts';
import request from 'supertest';
import { assert, afterEach, beforeAll, expect, vi } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { InMemoryRateLimiter, RATE_LIMITER, RateLimitGuard } from '@/common/rate-limit';
import { AuditRepository, AuditService, type AuditRow, type AuditStore } from '@/modules/audit';
import { AUTH_CONFIG, type AuthConfig } from '@/modules/auth/auth.config';
import { MS_PER_SECOND } from '@/modules/auth/auth.constants';
import { AuthController } from '@/modules/auth/auth.controller';
import { Public, RequirePermission } from '@/modules/auth/auth.decorators';
import { AuthRepository } from '@/modules/auth/auth.repository';
import { AuthService } from '@/modules/auth/auth.service';
import {
  type AuthContext,
  type AuthStore,
  type LoginUser,
  type NewRefreshToken,
  type StoredRefreshToken,
} from '@/modules/auth/auth.types';
import { JwtAuthGuard } from '@/modules/auth/jwt-auth.guard';
import { PasswordService } from '@/modules/auth/password.service';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { SessionService } from '@/modules/auth/session.service';
import { TokenService } from '@/modules/auth/token.service';

import { FastPasswordService } from './fast-password.service';

export const PASSWORD = 'correct-horse-battery';
export const ORG_ID = '0198a000-0000-7000-8000-000000000001';
export const BRANCH_ID = '0198a000-0000-7000-8000-0000000000b1';
export const CASHIER_ID = '0198a000-0000-7000-8000-0000000000c1';
const MANAGER_ID = '0198a000-0000-7000-8000-0000000000c2';
export const LOCKED_ID = '0198a000-0000-7000-8000-0000000000c3';

export const CONFIG: AuthConfig = {
  accessSecret: 'test-secret-that-is-at-least-32-chars-long',
  accessTtlSeconds: 900,
  refreshTtlSeconds: 3600,
  refreshReuseGraceSeconds: 30,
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

  private waitForRotation?: () => Promise<void>;

  // Let both callers read the active token before either rotation commits.
  synchronizeNextTwoRotations(): void {
    this.waitForRotation = () =>
      new Promise<void>((resolve) => {
        this.waitForRotation = () => {
          this.waitForRotation = undefined;
          resolve();
          return Promise.resolve();
        };
      });
  }

  constructor(private readonly accounts: Account[]) {}

  findLoginUserByEmail(email: string): Promise<LoginUser | null> {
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
    await this.waitForRotation?.();
    const old = [...this.tokens.values()].find((token) => token.id === oldId);
    if (!old || old.revokedAt) {
      return false;
    }
    old.revokedAt = new Date();
    await this.createRefreshToken(next);
    return true;
  }

  hasActiveRefreshToken(familyId: string, now: Date): Promise<boolean> {
    return Promise.resolve(
      [...this.tokens.values()].some(
        (token) => token.familyId === familyId && !token.revokedAt && token.expiresAt > now,
      ),
    );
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
let passwordHash = '';

function isHttpServer(value: unknown): value is Server {
  return value instanceof Server;
}

type Fixture = {
  server: Server;
  store: MemoryStore;
  tokens: TokenService;
  auditRows: AuditRow[];
};

export async function start(): Promise<Fixture> {
  const auditRows: AuditRow[] = [];
  const auditStore: AuditStore = {
    insert: (row) => {
      auditRows.push(row);
      return Promise.resolve();
    },
  };
  const store = new MemoryStore([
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
      { provide: PasswordService, useClass: FastPasswordService },
      TokenService,
      SessionService,
      AuthService,
      { provide: RATE_LIMITER, useValue: new InMemoryRateLimiter() },
      { provide: APP_GUARD, useClass: RateLimitGuard },
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  }).compile();
  const tokens = moduleRef.get(TokenService);
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  const server: unknown = app.getHttpServer();
  assert(isHttpServer(server));
  return { server, store, tokens, auditRows };
}

export async function login(
  server: Server,
  email: string,
  password = PASSWORD,
): Promise<LoginResponse> {
  const response = await request(server).post('/auth/login').send({ email, password });
  expect(response.status).toBe(HttpStatus.OK);
  return loginResponseSchema.parse(response.body);
}

beforeAll(async () => {
  passwordHash = await new FastPasswordService().hash(PASSWORD);
});

/** Moves `Date` forward. Only the clock is faked, so sockets and timers keep working. */
export function jumpForward(seconds: number): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + seconds * MS_PER_SECOND);
}

afterEach(async () => {
  vi.useRealTimers();
  await app?.close();
  app = undefined;
});
