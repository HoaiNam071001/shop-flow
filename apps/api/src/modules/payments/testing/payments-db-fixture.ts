import { Server } from 'node:http';

import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PERMISSIONS } from '@shopflow/contracts';
import { type Request } from 'express';
import { assert } from 'vitest';

import { HttpExceptionFilter } from '@/common/errors/http-exception.filter';
import { AuditModule } from '@/modules/audit';
import { type AuthContext, type Grant } from '@/modules/auth';
import { PermissionsGuard } from '@/modules/auth/permissions.guard';
import { BankAccountsController } from '@/modules/payments/bank-accounts.controller';
import { PaymentMethodsController } from '@/modules/payments/payment-methods.controller';
import { PaymentSetupController } from '@/modules/payments/payment-setup.controller';
import { PaymentSetupRepository } from '@/modules/payments/payment-setup.repository';
import { PaymentSetupService } from '@/modules/payments/payment-setup.service';
import { PrismaService } from '@/prisma/prisma.service';

export type PaymentsSeed = {
  actorId: string;
  organizationId: string;
  branchId: string;
  otherBranchId: string;
};

/** `owner`: config for the whole organization. `manager`: config in one branch. `cashier`: reads. */
export type FixtureRole = 'owner' | 'manager' | 'cashier';

export type PaymentsDbFixture = {
  server: Server;
  prisma: PrismaService;
  seed: () => Promise<PaymentsSeed>;
  close: () => Promise<void>;
};

function grantsOf(role: string | undefined, branchId: string): Grant[] {
  const read = [PERMISSIONS.PAYMENT_TAKE];
  const manage = [PERMISSIONS.PAYMENT_TAKE, PERMISSIONS.CONFIG_MANAGE];
  if (role === 'owner') {
    return [{ roleKey: 'fixture', branchId: null, permissions: manage }];
  }
  return [{ roleKey: 'fixture', branchId, permissions: role === 'manager' ? manage : read }];
}

function guard(actors: Map<string, PaymentsSeed>): new () => CanActivate {
  @Injectable()
  class FixtureAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const request = context.switchToHttp().getRequest<Request & { auth?: AuthContext }>();
      const actor = actors.get(request.header('x-fixture-actor') ?? '');
      if (!actor) {
        return false;
      }
      request.auth = {
        userId: actor.actorId,
        organizationId: actor.organizationId,
        email: 'payments@example.test',
        displayName: 'Payments test',
        grants: grantsOf(request.header('x-fixture-role'), actor.branchId),
      };
      return true;
    }
  }
  return FixtureAuthGuard;
}

async function seedDb(prisma: PrismaService): Promise<PaymentsSeed> {
  const { id: organizationId } = await prisma.organization.create({
    data: { name: 'Payments test' },
  });
  const branch = await prisma.branch.create({ data: { organizationId, name: 'Main', code: 'A' } });
  const other = await prisma.branch.create({ data: { organizationId, name: 'Other', code: 'B' } });
  const actor = await prisma.user.create({
    data: {
      organizationId,
      email: `payments-${organizationId}@example.test`,
      displayName: 'Fixture',
      passwordHash: 'fixture',
    },
  });
  return { organizationId, branchId: branch.id, otherBranchId: other.id, actorId: actor.id };
}

function isServer(value: unknown): value is Server {
  return value instanceof Server;
}

export async function startPaymentsDb(url: string): Promise<PaymentsDbFixture> {
  const actors = new Map<string, PaymentsSeed>();
  const prisma = new PrismaService({ datasourceUrl: url });
  const module = await Test.createTestingModule({
    imports: [AuditModule],
    controllers: [PaymentSetupController, PaymentMethodsController, BankAccountsController],
    providers: [
      PaymentSetupRepository,
      PaymentSetupService,
      { provide: PrismaService, useValue: prisma },
      { provide: APP_GUARD, useClass: guard(actors) },
      { provide: APP_GUARD, useClass: PermissionsGuard },
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();
  const app = module.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  const server: unknown = app.getHttpServer();
  assert(isServer(server));
  return {
    server,
    prisma,
    close: () => app.close(),
    seed: async () => {
      const seed = await seedDb(prisma);
      actors.set(seed.actorId, seed);
      return seed;
    },
  };
}
