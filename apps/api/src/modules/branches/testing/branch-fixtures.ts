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
import { BranchAdminController } from '@/modules/branches/branch-admin.controller';
import { BranchAdminService } from '@/modules/branches/branch-admin.service';
import { BranchAdminStore } from '@/modules/branches/branch-admin.types';

import { MemoryBranchAdminStore } from './memory-branch-admin-store';

export const ORG_A = '0198a000-0000-7000-8000-000000000001';
export const ORG_B = '0198a000-0000-7000-8000-000000000002';
export const BRANCH_TT = '0198b000-0000-7000-8000-000000000001';
export const BRANCH_Q7 = '0198b000-0000-7000-8000-000000000002';
export const BRANCH_OTHER_ORG = '0198b000-0000-7000-8000-000000000003';

/** Test callers. The manager works in BRANCH_TT only; the cashier has no `branch.manage`. */
const ROLES = {
  owner: { branchId: null, permissions: [PERMISSIONS.BRANCH_MANAGE] },
  manager: { branchId: BRANCH_TT, permissions: [PERMISSIONS.BRANCH_MANAGE] },
  cashier: { branchId: BRANCH_TT, permissions: [PERMISSIONS.TABLE_VIEW] },
} satisfies Record<string, Omit<Grant, 'roleKey'>>;

function isRole(value: string): value is keyof typeof ROLES {
  return Object.hasOwn(ROLES, value);
}

/** The caller is named by the `x-test-role` header; permissions run for real. */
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

/** A50 endpoints over an in-memory store with TT and Q7 in ORG_A and one branch of ORG_B. */
export async function startBranches(): Promise<{
  server: Server;
  store: MemoryBranchAdminStore;
  audit: ReturnType<typeof vi.fn>;
}> {
  const store = new MemoryBranchAdminStore();
  store.seed({ id: BRANCH_TT, code: 'TT', name: 'CN Trung tâm', organizationId: ORG_A });
  store.seed({ id: BRANCH_Q7, code: 'Q7', name: 'CN Quận 7', organizationId: ORG_A });
  store.seed({ id: BRANCH_OTHER_ORG, code: 'XX', organizationId: ORG_B });
  const audit = vi.fn(() => Promise.resolve());
  const moduleRef = await Test.createTestingModule({
    controllers: [BranchAdminController],
    providers: [
      { provide: BranchAdminStore, useValue: store },
      { provide: AuditService, useValue: { record: audit } },
      BranchAdminService,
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
