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
import { PasswordService, type Grant } from '@/modules/auth';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { FastPasswordService } from '@/modules/auth/testing/fast-password.service';
import { StaffController } from '@/modules/staff/staff.controller';
import { StaffService } from '@/modules/staff/staff.service';
import { StaffStore } from '@/modules/staff/staff.types';

import { KNOWN_BRANCH_ID, MemoryStaffStore, OWNER_ROLE_ID } from './memory-staff-store';

export const ORG_A = '0198a000-0000-7000-8000-000000000001';

/** Test callers: the owner manages staff; the manager has `user.manage` for one branch only. */
export const CALLER_ID = '0198f000-0000-7000-8000-000000000001';
const ROLES = {
  owner: { branchId: null, permissions: [PERMISSIONS.USER_MANAGE] },
  manager: { branchId: KNOWN_BRANCH_ID, permissions: [PERMISSIONS.USER_MANAGE] },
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
      userId: CALLER_ID,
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

/** A40 endpoints over an in-memory store; the caller is a seeded active owner. */
export async function startStaff(): Promise<{
  server: Server;
  store: MemoryStaffStore;
  audit: ReturnType<typeof vi.fn>;
}> {
  const store = new MemoryStaffStore();
  store.seed(ORG_A, {
    id: CALLER_ID,
    name: 'Chủ cửa hàng',
    email: 'owner@example.com',
    grants: [{ roleId: OWNER_ROLE_ID, roleName: 'Chủ', branchId: null, branchName: null }],
  });
  const audit = vi.fn(() => Promise.resolve());
  const moduleRef = await Test.createTestingModule({
    controllers: [StaffController],
    providers: [
      { provide: StaffStore, useValue: store },
      { provide: PasswordService, useClass: FastPasswordService },
      { provide: AuditService, useValue: { record: audit } },
      StaffService,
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
