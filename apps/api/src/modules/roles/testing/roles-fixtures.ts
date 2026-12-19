import { Server } from 'node:http';

import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  type INestApplication,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PERMISSIONS } from '@shopflow/contracts';
import { type Request } from 'express';
import { afterEach, assert, vi } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { AuditService } from '@/modules/audit';
import { type Grant } from '@/modules/auth';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { RolesController } from '@/modules/roles/roles.controller';
import { RolesService } from '@/modules/roles/roles.service';
import { RoleStore } from '@/modules/roles/roles.types';

import { MemoryRoleStore } from './memory-role-store';

export const ORG_A = '0198a000-0000-7000-8000-000000000001';

/** Test callers: the owner manages roles; the staff admin only reads them; the cashier neither. */
const ROLES = {
  owner: { branchId: null, permissions: [PERMISSIONS.ROLE_MANAGE, PERMISSIONS.USER_MANAGE] },
  staffAdmin: { branchId: null, permissions: [PERMISSIONS.USER_MANAGE] },
  branchOwner: {
    branchId: '0198b000-0000-7000-8000-000000000001',
    permissions: [PERMISSIONS.ROLE_MANAGE],
  },
  cashier: { branchId: null, permissions: [PERMISSIONS.TABLE_VIEW] },
} satisfies Record<string, Omit<Grant, 'roleKey'>>;

function isRole(value: string): value is keyof typeof ROLES {
  return Object.hasOwn(ROLES, value);
}

@Injectable()
class HeaderAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { auth?: unknown }>();
    const header = String(request.headers['x-test-role'] ?? 'owner');
    const role = isRole(header) ? header : 'owner';
    request.auth = {
      userId: '0198f000-0000-7000-8000-000000000001',
      organizationId: ORG_A,
      email: `${role}@example.com`,
      displayName: role,
      grants: [{ roleKey: role, ...ROLES[role] }],
    };
    return true;
  }
}

function isHttpServer(value: unknown): value is Server {
  return value instanceof Server;
}

let app: INestApplication | undefined;

/** A41 endpoints over an in-memory store holding the default Cashier role. */
export async function startRoles(): Promise<{
  server: Server;
  store: MemoryRoleStore;
  audit: ReturnType<typeof vi.fn>;
}> {
  const store = new MemoryRoleStore();
  store.seed(ORG_A, {
    key: 'cashier',
    name: 'Thu ngân',
    isSystem: true,
    userCount: 2,
    permissions: [PERMISSIONS.MENU_VIEW, PERMISSIONS.PAYMENT_TAKE],
  });
  const audit = vi.fn(() => Promise.resolve());
  const moduleRef = await Test.createTestingModule({
    controllers: [RolesController],
    providers: [
      { provide: RoleStore, useValue: store },
      { provide: AuditService, useValue: { record: audit } },
      RolesService,
      { provide: APP_GUARD, useClass: HeaderAuthGuard },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  }).compile();
  app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  const server: unknown = app.getHttpServer();
  assert(isHttpServer(server));
  return { server, store, audit };
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});
