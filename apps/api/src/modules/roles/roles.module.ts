import { Module } from '@nestjs/common';

import { AuditModule } from '@/modules/audit';
import { PrismaModule } from '@/prisma/prisma.module';

import { RolesController } from './roles.controller';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';
import { RoleStore } from './roles.types';

/** A41 Role và permission. */
@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [RolesController],
  providers: [{ provide: RoleStore, useClass: RolesRepository }, RolesService],
})
export class RolesModule {}
